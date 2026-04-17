import { NextResponse } from "next/server";
import { createClient as createMiddlewareSupabaseClient } from "@/utils/supabase/middleware";

const protectedRoutes = [
  "/dashboard",
  "/profile",
  "/resume",
  "/interview",
  "/ai-cover-letter",
  "/onboarding",
];

function isProtectedRoute(pathname) {
  return protectedRoutes.some((route) => pathname.startsWith(route));
}

export default async function middleware(req) {
  let supabase;
  let response;

  try {
    const client = createMiddlewareSupabaseClient(req);
    supabase = client.supabase;
    response = client.response;
  } catch {
    if (isProtectedRoute(req.nextUrl.pathname)) {
      const signInUrl = new URL("/sign-in", req.url);
      signInUrl.searchParams.set("redirectTo", req.nextUrl.pathname);
      return NextResponse.redirect(signInUrl);
    }

    return NextResponse.next();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtectedRoute(req.nextUrl.pathname)) {
    const signInUrl = new URL("/sign-in", req.url);
    signInUrl.searchParams.set("redirectTo", req.nextUrl.pathname);
    return NextResponse.redirect(signInUrl);
  }

  return response;
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
