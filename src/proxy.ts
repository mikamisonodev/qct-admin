import { NextRequest, NextResponse } from "next/server";

import authClient from "@/lib/auth-client";

export async function proxy(request: NextRequest) {
    const session = await authClient.getSession({
        fetchOptions: {
            baseURL: `http://${process.env.API_HOST}:5500/auth`,
            headers: request.headers,
        },
    });

    const { pathname } = request.nextUrl;
    const isAuthRoute = pathname === "/auth" || pathname.startsWith("/auth/");
    const isAddAccountRoute = pathname === "/auth/add-account";

    if (!session.data) {
        // Signed-out users may only browse the auth pages, except for the
        // add-account page which requires an existing session.
        if (!isAuthRoute || isAddAccountRoute) {
            return NextResponse.redirect(new URL("/auth/login", request.url));
        }
    } else if (isAuthRoute && !isAddAccountRoute) {
        // Signed-in users are redirected away from auth pages, but must still
        // be able to add another account to the current device.
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/auth/:path*", "/dashboard/:path*"],
};
