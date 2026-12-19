import { NextResponse } from "next/server";

const PROTECTED = ["/dashboard", "/employees"];
const AUTH_PAGES = ["/login", "/register"];

export function middleware(request) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has("sid");

  if (PROTECTED.some((path) => pathname === path || pathname.startsWith(`${path}/`)) && !hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    if (pathname !== "/dashboard") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (AUTH_PAGES.includes(pathname) && hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/employees/:path*", "/login", "/register"],
};
