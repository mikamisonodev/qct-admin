"use client";

import { Sidebar } from "@/components/ui/sidebar";
import authClient from "@/lib/auth-client";

const sidebarItems = {
    admin: [],
    poiOwner: [],
};

const AppSidebar = () => {
    const session = authClient.useSession();

    return <Sidebar collapsible="icon"></Sidebar>;
};

export default AppSidebar;
