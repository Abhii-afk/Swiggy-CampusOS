import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import {
  getSessionTokens,
  saveSessionTokens,
  type StoredTokenSet,
} from "@/lib/oauth-store";
import type { SwiggyMcpEnvelope } from "@/lib/types";

export type SwiggyServerDomain = "food" | "dineout";

export const SWIGGY_FOOD_TOOLS = new Set([
  "get_addresses",
  "search_restaurants",
  "search_menu",
  "get_restaurant_menu",
  "get_food_cart",
  "update_food_cart",
  "flush_food_cart",
  "fetch_food_coupons",
  "apply_food_coupon",
  "get_payment_options",
  "place_food_order",
  "get_food_orders",
  "report_error",
]);

export const SWIGGY_DINEOUT_TOOLS = new Set([
  "search_restaurants_dineout",
  "get_restaurant_details",
  "get_available_slots",
  "book_table",
  "get_booking_status",
  "report_error",
]);

/**
 * Official Swiggy MCP rule:
 * These mutation tools are NOT idempotent and must NEVER be auto-retried.
 */
export const NON_IDEMPOTENT_TOOLS = new Set([
  "place_food_order",
  "checkout",
  "book_table",
  "place_event_order",
]);

export function getSwiggyBaseUrl(): string {
  return (process.env.SWIGGY_MCP_BASE_URL || "https://mcp.swiggy.com").replace(
    /\/+$/,
    ""
  );
}

export function getServerEndpoint(domain: SwiggyServerDomain): string {
  if (domain === "food") {
    return process.env.SWIGGY_MCP_FOOD_URL || `${getSwiggyBaseUrl()}/food`;
  }
  return process.env.SWIGGY_MCP_DINEOUT_URL || `${getSwiggyBaseUrl()}/dineout`;
}

/**
 * Proactive OAuth 2.1 token refresh when <= 60 seconds remain.
 * Per /docs/start/authenticate.md: POST /auth/token with grant_type=refresh_token.
 */
export async function ensureFreshToken(sid: string): Promise<StoredTokenSet> {
  const tokens = getSessionTokens(sid);
  if (!tokens) {
    throw new Error("NOT_AUTHENTICATED");
  }

  const remainingMs = tokens.expiresAtMs - Date.now();
  if (remainingMs > 60_000) {
    return tokens;
  }

  if (!tokens.refreshToken) {
    throw new Error("TOKEN_EXPIRED_NO_REFRESH");
  }

  const res = await fetch(`${getSwiggyBaseUrl()}/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "refresh_token",
      refresh_token: tokens.refreshToken,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`REFRESH_FAILED:${res.status}:${body}`);
  }

  const json = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    token_type?: string;
    expires_in: number;
    scope?: string;
  };

  const refreshed: StoredTokenSet = {
    accessToken: json.access_token,
    refreshToken: json.refresh_token ?? json.access_token,
    tokenType: json.token_type ?? "Bearer",
    scope: json.scope ?? tokens.scope,
    expiresAtMs: Date.now() + json.expires_in * 1000,
    clientId: tokens.clientId,
    updatedAtMs: Date.now(),
  };

  saveSessionTokens(sid, refreshed);
  return refreshed;
}

interface RawMcpResult {
  isError?: boolean;
  structuredContent?: unknown;
  content?: Array<{ type: string; text?: string }>;
}

/**
 * Parses a Swiggy MCP tool result strictly per official doc rules:
 * 1. Read structuredContent first.
 * 2. Fall back to JSON envelope in content[0].text ({ success, data, message }).
 * 3. Check BOTH result.isError AND payload.success === false && payload.error != null.
 */
export function parseSwiggyToolResult(raw: RawMcpResult): {
  isError: boolean;
  payload: SwiggyMcpEnvelope;
} {
  let candidate: unknown = raw.structuredContent;

  if (
    candidate == null ||
    (typeof candidate === "object" && Object.keys(candidate as object).length === 0)
  ) {
    const firstText = raw.content?.find((c) => c.type === "text" && c.text)?.text;
    if (firstText) {
      try {
        candidate = JSON.parse(firstText);
      } catch {
        return {
          isError: Boolean(raw.isError),
          payload: raw.isError
            ? { success: false, error: { message: firstText } }
            : { success: true, message: firstText, data: { text: firstText } },
        };
      }
    }
  }

  if (candidate && typeof candidate === "object") {
    const obj = candidate as Record<string, unknown>;
    const hasEnvelopeError =
      obj.success === false && obj.error != null;
    const isErr = Boolean(raw.isError) || hasEnvelopeError;

    if ("success" in obj) {
      return {
        isError: isErr,
        payload: obj as unknown as SwiggyMcpEnvelope,
      };
    }

    return {
      isError: isErr,
      payload: {
        success: !isErr,
        data: obj,
      },
    };
  }

  return {
    isError: Boolean(raw.isError),
    payload: {
      success: !raw.isError,
      data: candidate,
    },
  };
}

export async function callLiveSwiggyMcp(params: {
  sid: string;
  domain: SwiggyServerDomain;
  toolName: string;
  args: Record<string, unknown>;
}): Promise<{
  endpoint: string;
  latencyMs: number;
  httpStatus: number;
  isError: boolean;
  envelope: SwiggyMcpEnvelope;
}> {
  const { sid, domain, toolName, args } = params;
  const endpoint = getServerEndpoint(domain);
  const start = Date.now();

  const tokens = await ensureFreshToken(sid);

  const client = new Client(
    { name: "swiggy-campusos", version: "1.0.0" },
    { capabilities: {} }
  );

  const transport = new StreamableHTTPClientTransport(new URL(endpoint), {
    requestInit: {
      headers: {
        Authorization: `Bearer ${tokens.accessToken}`,
        Accept: "application/json, text/event-stream",
      },
    },
  });

  try {
    await client.connect(transport);

    // Note: NON_IDEMPOTENT_TOOLS are explicitly NEVER auto-retried here.
    const raw = (await client.callTool({
      name: toolName,
      arguments: args,
    })) as RawMcpResult;

    const { isError, payload } = parseSwiggyToolResult(raw);

    return {
      endpoint,
      latencyMs: Date.now() - start,
      httpStatus: isError ? 200 : 200,
      isError,
      envelope: payload,
    };
  } finally {
    await transport.close().catch(() => undefined);
  }
}
