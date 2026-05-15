import { type NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { guestRegex, isDevelopmentEnvironment } from "./lib/constants";
import { isLocale, pickLocale } from "./lib/i18n/config";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/ping")) {
    return new Response("pong", { status: 200 });
  }

  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

  const firstSegment = pathname.split("/")[1] ?? "";
  const hasLocalePrefix = isLocale(firstSegment);
  const isApi = pathname.startsWith("/api/");
  const looksLikeAsset = /\.[a-zA-Z0-9]{1,8}$/.test(pathname);

  if (looksLikeAsset) {
    return NextResponse.next();
  }

  if (!(hasLocalePrefix || isApi)) {
    const locale = pickLocale({
      acceptLanguage: request.headers.get("accept-language"),
      country:
        request.headers.get("x-vercel-ip-country") ??
        request.headers.get("cf-ipcountry"),
    });
    const target = new URL(
      `${base}/${locale}${pathname === "/" ? "" : pathname}${request.nextUrl.search}`,
      request.url
    );
    return NextResponse.redirect(target, 308);
  }

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
    secureCookie: !isDevelopmentEnvironment,
  });

  if (!token) {
    const redirectUrl = encodeURIComponent(new URL(request.url).pathname);

    return NextResponse.redirect(
      new URL(`${base}/api/auth/guest?redirectUrl=${redirectUrl}`, request.url)
    );
  }

  const isGuest = guestRegex.test(token?.email ?? "");

  if (token && !isGuest && hasLocalePrefix) {
    const rest = pathname.slice(firstSegment.length + 1) || "/";
    if (rest === "/login" || rest === "/register") {
      return NextResponse.redirect(
        new URL(`${base}/${firstSegment}`, request.url)
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
