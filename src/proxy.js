// src/proxy.js
// Runs before every matching request (Next.js 16 calls this file "proxy",
// older versions called it "middleware").
// Quick first check: no session cookie = send to /login.
// The full check (valid session + correct role) happens in the
// admin and resident layouts using requireAdmin() / requireResident().

import { NextResponse } from "next/server";

export function proxy(request) {
  const hasSession = request.cookies.has("ams_session");

  if (!hasSession) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

// Only run for private areas.
export const config = {
  matcher: ["/admin/:path*", "/resident/:path*"],
};
