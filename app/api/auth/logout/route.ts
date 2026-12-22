import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  deleteSessionTokens,
  getSessionTokens,
  verifySignedSessionCookie,
} from "@/lib/oauth-store";
import { getSwiggyBaseUrl } from "@/lib/swiggy-mcp-client";

export async function POST(req: NextRequest) {
  const sid = verifySignedSessionCookie(
    req.cookies.get(SESSION_COOKIE_NAME)?.value
  );

  if (sid) {
    const tokens = getSessionTokens(sid);
    if (tokens) {
      await fetch(`${getSwiggyBaseUrl()}/auth/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokens.accessToken}`,
        },
      }).catch(() => undefined);
    }
    deleteSessionTokens(sid);
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
