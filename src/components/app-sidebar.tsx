"use client";

import { ChevronRight, ChevronsUpDown, LogOut, MapPin, Settings, UserCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar";
import { siteConfig } from "@/configs/site";
import { useIsMobile } from "@/hooks/use-mobile";
import authClient from "@/lib/auth-client";
import { avatarUrl } from "@/lib/utils";

const AppSidebar = () => {
    const [logoutAlertOpen, setLogoutAlertOpen] = useState(false);

    const router = useRouter();
    const isMobile = useIsMobile();
    const session = authClient.useSession();

    if (!session.data) {
        return <></>;
    }

    const handleLogout = async () => {
        await authClient.signOut({ callbackURL: "/auth/login" });

        router.push("/auth/login");
    };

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
            <SidebarContent></SidebarContent>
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
                <AlertDialog open={logoutAlertOpen} onOpenChange={setLogoutAlertOpen}>
                    <AlertDialogContent>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will log you out of the application and you will
                                    need to log in again to continue using it.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleLogout}>Logout</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialogContent>
                </AlertDialog>
            </SidebarFooter>
        </Sidebar>
    );
};

export default AppSidebar;
