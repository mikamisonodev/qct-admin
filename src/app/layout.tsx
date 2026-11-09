import "@/styles/globals.css";

import type { Metadata } from "next";

import QueryProvider from "@/components/providers/query-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { inter } from "@/configs/font";
import { siteConfig } from "@/configs/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
    title: {
        default: siteConfig.title,
        template: `%s - ${siteConfig.title}`,
    },
};

const RootLayout = ({ children }: LayoutProps<"/">) => {
    return (
        <html lang="en" dir="ltr" suppressHydrationWarning>
            <body className={cn("h-full antialiased font-sans", inter.variable)}>
                <QueryProvider>
                    <ThemeProvider>
                        <TooltipProvider>{children}</TooltipProvider>
                        <Toaster />
                    </ThemeProvider>
                </QueryProvider>
            </body>
        </html>
    );
};

export default RootLayout;
