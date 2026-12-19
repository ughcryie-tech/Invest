import { NextResponse, type NextRequest } from "next/server";
import { authMode, COOKIE, sessionToken, timingSafeEqual } from "@/lib/auth";

export async function proxy(req: NextRequest) {
  const mode = authMode();
  if (mode === "open") return NextResponse.next();
  if (mode === "locked") {
    return new NextResponse("Morningstar is locked: set the APP_PASSWORD environment variable.", { status: 503 });
  }
  const cookie = req.cookies.get(COOKIE)?.value ?? "";
  const expected = await sessionToken(process.env.APP_PASSWORD!);
  if (cookie && timingSafeEqual(cookie, expected)) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!login|_next/static|_next/image|favicon.ico).*)"],
};
