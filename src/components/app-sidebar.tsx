"use client";

import { ChevronRight, ChevronsUpDown, LogOut, MapPin, Moon, Settings, Sun, UserCircle } from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useState } from "react";

import LogoutAlert from "@/components/logout-alert";
import SettingsDialog from "@/components/settings-dialog";
import SwitchAccountDialog from "@/components/switch-account-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar";
import { navigationByRole } from "@/configs/navigation";
import type { UserRole } from "@/configs/roles";
import { siteConfig } from "@/configs/site";
import { useIsMobile } from "@/hooks/use-mobile";
import authClient from "@/lib/auth-client";
import { avatarUrl } from "@/lib/utils";

const AppSidebar = () => {
    const [logoutAlertOpen, setLogoutAlertOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [switchAccountOpen, setSwitchAccountOpen] = useState(false);
    const { theme, setTheme } = useTheme();

    const isMobile = useIsMobile();
    const session = authClient.useSession();

    if (!session.data) {
        return <></>;
    }

    const role: UserRole =
        session.data.user.role && session.data.user.role in navigationByRole
            ? (session.data.user.role as UserRole)
            : "user";
    const navigationGroups = navigationByRole[role];

    const userAvatarUrl = session.data.user.image
        ? avatarUrl(session.data.user.id, session.data.user.image)
        : undefined;

    return (
        <Sidebar collapsible="icon">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                            render={<Link href="/dashboard" />}
                            size="lg"
                        >
                            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                                <MapPin className="size-4" />
                            </div>
                            <span className="truncate font-medium">{siteConfig.title}</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
                {navigationGroups.map(group => (
                    <SidebarGroup key={group.title}>
                        <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
                        <SidebarMenu>
                            {group.items.map(item => (
                                <SidebarMenuItem key={item.href}>
                                    <SidebarMenuButton tooltip={item.title} render={<Link href={item.href} />}>
                                        <item.icon className="size-4" />
                                        {item.title}
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroup>
                ))}
            </SidebarContent>
            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                                render={<SidebarMenuButton size="lg" />}
                            >
                                <Avatar key={userAvatarUrl ?? "fallback"} className="h-8 w-8 rounded-lg">
                                    <AvatarImage alt={session.data.user.name} src={userAvatarUrl} />
                                    <AvatarFallback className="rounded-lg">
                                        {session.data.user.name[0].toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="grid flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-medium">{session.data.user.name}</span>
                                    <span className="truncate text-xs">{session.data.user.email}</span>
                                </div>
                                <ChevronsUpDown className="ml-auto size-4" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
                                side={isMobile ? "bottom" : "right"}
                                align="end"
                                sideOffset={4}
                            >
                                <DropdownMenuGroup className="p-0 font-normal">
                                    <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                                        <Avatar key={userAvatarUrl ?? "fallback"} className="h-8 w-8 rounded-lg">
                                            <AvatarImage alt={session.data.user.name} src={userAvatarUrl} />
                                            <AvatarFallback className="rounded-lg">
                                                {session.data.user.name[0].toUpperCase()}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="grid flex-1 text-left text-sm leading-tight">
                                            <span className="truncate font-medium">{session.data.user.name}</span>
                                            <span className="truncate text-xs">{session.data.user.email}</span>
                                        </div>
                                    </div>
                                </DropdownMenuGroup>
                                <DropdownMenuSeparator />
                                <DropdownMenuGroup>
                                    <DropdownMenuItem onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                                        {theme === "dark" ? (
                                            <>
                                                <Sun />
                                                Light mode
                                            </>
                                        ) : (
                                            <>
                                                <Moon />
                                                Dark mode
                                            </>
                                        )}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setSettingsOpen(true)}>
                                        <Settings />
                                        Settings
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setSwitchAccountOpen(true)}>
                                        <UserCircle />
                                        Switch account
                                        <ChevronRight className="ml-auto" />
                                    </DropdownMenuItem>
                                </DropdownMenuGroup>
                                <DropdownMenuSeparator />
                                <DropdownMenuGroup>
                                    <DropdownMenuItem variant="destructive" onClick={() => setLogoutAlertOpen(true)}>
                                        <LogOut />
                                        Log out
                                    </DropdownMenuItem>
                                </DropdownMenuGroup>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </SidebarMenuItem>
                </SidebarMenu>
                <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
                <SwitchAccountDialog open={switchAccountOpen} onOpenChange={setSwitchAccountOpen} />
                <LogoutAlert open={logoutAlertOpen} onOpenChange={setLogoutAlertOpen} />
            </SidebarFooter>
        </Sidebar>
    );
};

export default AppSidebar;
