import "@/styles/globals.css";

import type { Metadata } from "next";

import { inter } from "@/configs/font";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Hệ Thống Du Lịch Ẩm Thực Quận 4" };

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en" className={cn("h-full antialiased font-sans", inter.variable)}>
            <body>{children}</body>
        </html>
    );
}
