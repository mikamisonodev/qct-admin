import "@/styles/globals.css";

import type { Metadata } from "next";

import { TooltipProvider } from "@/components/ui/tooltip";
import { inter } from "@/configs/font";
import { siteConfig } from "@/configs/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
    title: {
        default: siteConfig.title,
        template: `${siteConfig.title} - %s`,
    },
};

const RootLayout = ({ children }: LayoutProps<"/">) => {
    return (
        <html lang="en" dir="ltr" suppressHydrationWarning>
            <body className={cn("h-full antialiased font-sans", inter.variable)}>
                <TooltipProvider>{children}</TooltipProvider>
            </body>
        </html>
    );
};

export default RootLayout;
