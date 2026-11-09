import { BarChart3, Bell, BriefcaseBusiness, type LucideIcon, MapIcon, MapPin, UserCircle } from "lucide-react";

import type { UserRole } from "@/configs/roles";

export type NavigationItem = {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
};

export type NavigationGroup = {
    title: string;
    items: NavigationItem[];
};

export const navigationByRole: Record<UserRole, NavigationGroup[]> = {
    poiOwner: [
        {
            title: "Management",
            items: [
                {
                    title: "My POIs",
                    description: "Manage the places you own and keep their details up to date.",
                    href: "/dashboard/pois",
                    icon: MapPin,
                },
                {
                    title: "My Menus",
                    description: "Create and update the menus and dishes shown to visitors.",
                    href: "/dashboard/menus",
                    icon: MapIcon,
                },
                {
                    title: "Analytics",
                    description: "Track POI visits, localization audio listens, and menu traffic over time.",
                    href: "/dashboard/analytics",
                    icon: BarChart3,
                },
                {
                    title: "My Submissions",
                    description: "Track the activation requests you have sent to the admin team.",
                    href: "/dashboard/submissions",
                    icon: MapPin,
                },
                {
                    title: "Notification",
                    description: "Read the latest updates and feedback from the admin team.",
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
                    description: "Review and process applications from new POI owners.",
                    href: "/dashboard/owner-registration",
                    icon: BriefcaseBusiness,
                },
                {
                    title: "POIs Submissions",
                    description: "Approve or reject POI activation submissions.",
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
                    description: "Manage accounts, roles, bans, passwords and sessions.",
                    href: "/dashboard/users",
                    icon: UserCircle,
                },
            ],
        },
    ],
    user: [
        {
            title: "Registration",
            items: [
                {
                    title: "Owner Registration",
                    description: "Apply to become a POI owner and manage your places.",
                    href: "/dashboard/owner-registration",
                    icon: BriefcaseBusiness,
                },
            ],
        },
    ],
};
