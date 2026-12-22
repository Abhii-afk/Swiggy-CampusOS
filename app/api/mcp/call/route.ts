import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifySignedSessionCookie,
} from "@/lib/oauth-store";
import {
  NON_IDEMPOTENT_TOOLS,
  SWIGGY_DINEOUT_TOOLS,
  SWIGGY_FOOD_TOOLS,
  callLiveSwiggyMcp,
  type SwiggyServerDomain,
} from "@/lib/swiggy-mcp-client";

export async function POST(req: NextRequest) {
  const sid = verifySignedSessionCookie(
    req.cookies.get(SESSION_COOKIE_NAME)?.value
  );

  if (!sid) {
    return NextResponse.json(
      {
        error: "Not authenticated with Swiggy MCP. Connect via /api/auth/login.",
        isError: true,
      },
      { status: 401 }
    );
  }

  let body: {
    domain?: SwiggyServerDomain;
    toolName?: string;
    args?: Record<string, unknown>;
    userConfirmedOrder?: boolean;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const domain = body.domain;
  const toolName = body.toolName;
  const args = body.args ?? {};

  if (domain !== "food" && domain !== "dineout") {
    return NextResponse.json(
      { error: "Invalid domain. Must be 'food' or 'dineout'." },
      { status: 400 }
    );
  }

  const allowedSet =
    domain === "food" ? SWIGGY_FOOD_TOOLS : SWIGGY_DINEOUT_TOOLS;

  if (!toolName || !allowedSet.has(toolName)) {
    return NextResponse.json(
      { error: `Tool '${toolName}' is not in the verified ${domain} allowlist.` },
      { status: 400 }
    );
  }

  // Server-side guard: non-idempotent mutations require explicit human confirmation
  if (NON_IDEMPOTENT_TOOLS.has(toolName) && !body.userConfirmedOrder) {
    return NextResponse.json(
      {
        error: `Human confirmation required before calling non-idempotent tool '${toolName}'.`,
        isError: true,
      },
      { status: 400 }
    );
  }

  try {
    const result = await callLiveSwiggyMcp({
      sid,
      domain,
      toolName,
      args,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const isAuthError =
      message.includes("NOT_AUTHENTICATED") ||
      message.includes("TOKEN_EXPIRED") ||
      message.includes("REFRESH_FAILED") ||
      message.includes("401");

    return NextResponse.json(
      {
        isError: true,
        error: message,
        envelope: {
          success: false,
          error: { message },
        },
      },
      { status: isAuthError ? 401 : 502 }
    );
  }
}
