import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getSessionTokens,
  verifySignedSessionCookie,
} from "@/lib/oauth-store";

export async function GET(req: NextRequest) {
  const sid = verifySignedSessionCookie(
    req.cookies.get(SESSION_COOKIE_NAME)?.value
  );
  if (!sid) {
    return NextResponse.json({ authenticated: false });
  }
  const tokens = getSessionTokens(sid);
  if (!tokens) {
    return NextResponse.json({ authenticated: false });
  }

  const remainingSeconds = Math.max(
    0,
    Math.floor((tokens.expiresAtMs - Date.now()) / 1000)
  );

  return NextResponse.json({
    authenticated: true,
    expiresAtMs: tokens.expiresAtMs,
    remainingSeconds,
    scope: tokens.scope ?? "mcp:tools mcp:resources mcp:prompts",
  });
}
