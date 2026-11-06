"use client";

import {
    Bell,
    BriefcaseBusiness,
    ChevronRight,
    ChevronsUpDown,
    LogOut,
    MapIcon,
    MapPin,
    Settings,
    UserCircle,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import LogoutAlert from "@/components/logout-alert";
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
import { siteConfig } from "@/configs/site";
import { useIsMobile } from "@/hooks/use-mobile";
import authClient from "@/lib/auth-client";
import { avatarUrl } from "@/lib/utils";

const sidebarMenuItems = {
    poiOwner: [
        {
            title: "Management",
            items: [
                {
                    title: "My POIs",
                    href: "/dashboard/pois",
                    icon: MapPin,
                },
                {
                    title: "My Menus",
                    href: "/dashboard/menus",
                    icon: MapIcon,
                },
                {
                    title: "My Submissions",
                    href: "/dashboard/submissions",
                    icon: MapPin,
                },
                {
                    title: "Notification",
                    href: "/dashboard/notifications",
                    icon: Bell,
                },
            ],
        },
    ],
    admin: [
        {
            title: "Content Management",
            items: [
                {
                    title: "Owner Registrations",
                    href: "/dashboard/owner-registration",
                    icon: BriefcaseBusiness,
                },
                {
                    title: "POIs Submissions",
                    href: "/dashboard/submissions",
                    icon: MapPin,
                },
            ],
        },
        {
            title: "Account",
            items: [
                {
                    title: "Users",
                    href: "/dashboard/users",
                    icon: UserCircle,
                },
            ],
        },
    ],
    user: [],
};

const AppSidebar = () => {
    const [logoutAlertOpen, setLogoutAlertOpen] = useState(false);

    const isMobile = useIsMobile();
    const session = authClient.useSession();

    if (!session.data) {
        return <></>;
    }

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
                {sidebarMenuItems[session.data.user.role! as keyof typeof sidebarMenuItems].map((item, i) => (
                    <SidebarGroup key={i}>
                        <SidebarGroupLabel>{item.title}</SidebarGroupLabel>
                        <SidebarMenu>
                            {item.items.map((subItem, j) => (
                                <SidebarMenuItem key={j}>
                                    <SidebarMenuButton tooltip={subItem.title} render={<Link href={subItem.href} />}>
                                        <subItem.icon className="size-4" />
                                        {subItem.title}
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
                                <Avatar className="h-8 w-8 rounded-lg">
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
                                        <Avatar className="h-8 w-8 rounded-lg">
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
                                    <DropdownMenuItem>
                                        <Settings />
                                        Settings
                                    </DropdownMenuItem>
                                    <DropdownMenuItem>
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
                <LogoutAlert open={logoutAlertOpen} onOpenChange={setLogoutAlertOpen} />
            </SidebarFooter>
        </Sidebar>
    );
};

export default AppSidebar;
