import { NextResponse, type NextRequest } from "next/server";
export async function middleware(request: NextRequest) {
  try {
    const path = request.nextUrl.pathname;
    const sessionCookie = request.cookies.get("sb:session") || request.cookies.get("supabase-auth-token");
    if (path.startsWith("/dashboard") && !sessionCookie) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (path.startsWith("/login") && sessionCookie) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    if (path === "/" || path.startsWith("/login")) {
      return NextResponse.next();
    }
    if (!sessionCookie) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.next();
  } catch (error) {
    return NextResponse.next();
  }
}