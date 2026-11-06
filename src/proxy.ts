import { NextRequest, NextResponse } from "next/server";

import authClient from "@/lib/auth-client";

export async function proxy(request: NextRequest) {
    const session = await authClient.getSession({
        fetchOptions: { headers: request.headers },
    });

    if (!session.data && !request.nextUrl.pathname.startsWith("/auth")) {
        return NextResponse.redirect(new URL("/auth/login", request.url));
    }

    if (session.data && request.nextUrl.pathname.startsWith("/auth")) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/", "/auth/:path*", "/dashboard/:path*"],
};
