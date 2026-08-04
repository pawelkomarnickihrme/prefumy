import { type NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { guestRegex, isDevelopmentEnvironment } from "./lib/constants";
import { LOCALE_COOKIE, parseLocale } from "./lib/i18n";

// Seeds the UI language from the browser's Accept-Language on the first visit
// and never touches it again — the switcher in the sidebar owns it from then
// on. Geolocation is deliberately not used: a country says where someone is,
// not what they read.
function seedLocale(response: NextResponse, request: NextRequest): NextResponse {
  if (!request.cookies.has(LOCALE_COOKIE)) {
    response.cookies.set(
      LOCALE_COOKIE,
      parseLocale(request.headers.get("accept-language")),
      { path: "/", maxAge: 31_536_000, sameSite: "lax" }
    );
  }
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/ping")) {
    return new Response("pong", { status: 200 });
  }

  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
    secureCookie: !isDevelopmentEnvironment,
  });

  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

  if (!token) {
    const redirectUrl = encodeURIComponent(new URL(request.url).pathname);

    return NextResponse.redirect(
      new URL(`${base}/api/auth/guest?redirectUrl=${redirectUrl}`, request.url)
    );
  }

  const isGuest = guestRegex.test(token?.email ?? "");

  if (token && !isGuest && ["/login", "/register"].includes(pathname)) {
    return NextResponse.redirect(new URL(`${base}/`, request.url));
  }

  return seedLocale(NextResponse.next(), request);
}

export const config = {
  matcher: [
    "/",
    "/chat/:id",
    "/api/:path*",
    "/login",
    "/register",

    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
