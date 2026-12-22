import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  generatePkcePair,
  getCachedDcrClient,
  saveCachedDcrClient,
  savePkceState,
} from "@/lib/oauth-store";
import { getSwiggyBaseUrl } from "@/lib/swiggy-mcp-client";

export async function GET(req: NextRequest) {
  const baseUrl = getSwiggyBaseUrl();
  const appOrigin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") || req.nextUrl.origin;
  const redirectUri = `${appOrigin}/api/auth/callback`;
  const scopes =
    process.env.SWIGGY_OAUTH_SCOPES || "mcp:tools mcp:resources mcp:prompts";

  try {
    let clientId = getCachedDcrClient(redirectUri);

    // Dynamic Client Registration (RFC 7591) if no cached/configured client_id
    if (!clientId) {
      const regRes = await fetch(`${baseUrl}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: "Swiggy CampusOS (GEU Clement Town)",
          redirect_uris: [redirectUri],
          grant_types: ["authorization_code", "refresh_token"],
          response_types: ["code"],
          token_endpoint_auth_method: "none",
        }),
      });

      if (!regRes.ok) {
        const errText = await regRes.text().catch(() => "");
        return NextResponse.json(
          {
            error: "Dynamic Client Registration failed",
            status: regRes.status,
            detail: errText,
          },
          { status: 502 }
        );
      }

      const regData = (await regRes.json()) as { client_id: string };
      clientId = regData.client_id;
      saveCachedDcrClient(clientId, redirectUri);
    }

    const { codeVerifier, codeChallenge } = generatePkcePair();
    const state = crypto.randomBytes(24).toString("base64url");

    savePkceState({
      state,
      codeVerifier,
      clientId,
      redirectUri,
      createdAtMs: Date.now(),
    });

    const authUrl = new URL(`${baseUrl}/auth/authorize`);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("code_challenge", codeChallenge);
    authUrl.searchParams.set("code_challenge_method", "S256");
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("scope", scopes);

    return NextResponse.redirect(authUrl.toString());
  } catch (err) {
    return NextResponse.json(
      {
        error: "Unable to initiate Swiggy OAuth login",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
