import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  consumePkceState,
  createSessionId,
  saveSessionTokens,
  signSessionId,
} from "@/lib/oauth-store";
import { getSwiggyBaseUrl } from "@/lib/swiggy-mcp-client";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const oauthError = req.nextUrl.searchParams.get("error");
  const appOrigin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") || req.nextUrl.origin;

  if (oauthError) {
    return NextResponse.redirect(
      `${appOrigin}/?authError=${encodeURIComponent(oauthError)}`
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      `${appOrigin}/?authError=${encodeURIComponent("Missing code or state")}`
    );
  }

  const pkce = consumePkceState(state);
  if (!pkce) {
    return NextResponse.redirect(
      `${appOrigin}/?authError=${encodeURIComponent("Invalid or expired OAuth state")}`
    );
  }

  try {
    const tokenRes = await fetch(`${getSwiggyBaseUrl()}/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "authorization_code",
        code,
        code_verifier: pkce.codeVerifier,
        redirect_uri: pkce.redirectUri,
        client_id: pkce.clientId,
      }),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text().catch(() => "");
      return NextResponse.redirect(
        `${appOrigin}/?authError=${encodeURIComponent(
          `Token exchange failed (${tokenRes.status}): ${errText.slice(0, 120)}`
        )}`
      );
    }

    const tokens = (await tokenRes.json()) as {
      access_token: string;
      refresh_token?: string;
      token_type?: string;
      expires_in: number;
      scope?: string;
    };

    const sid = createSessionId();
    saveSessionTokens(sid, {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token ?? tokens.access_token,
      tokenType: tokens.token_type ?? "Bearer",
      scope: tokens.scope,
      expiresAtMs: Date.now() + tokens.expires_in * 1000,
      clientId: pkce.clientId,
      updatedAtMs: Date.now(),
    });

    const response = NextResponse.redirect(`${appOrigin}/?mode=live&connected=1`);
    response.cookies.set(SESSION_COOKIE_NAME, signSessionId(sid), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    return response;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.redirect(
      `${appOrigin}/?authError=${encodeURIComponent(msg.slice(0, 120))}`
    );
  }
}
