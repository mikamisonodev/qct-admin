"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import type { NextPage } from "next";
import Link from "next/link";

import AppSidebarHeader from "@/components/app-sidebar-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { navigationByRole } from "@/configs/navigation";
import { roleLabels, type UserRole } from "@/configs/roles";
import authClient from "@/lib/auth-client";
import { avatarUrl } from "@/lib/utils";

const DashboardSkeleton = () => (
    <div className="flex flex-1 flex-col gap-4 p-4">
        <Card>
            <CardHeader>
                <div className="flex items-center gap-4">
                    <Skeleton className="size-12 rounded-full" />
                    <div className="flex flex-col gap-2">
                        <Skeleton className="h-6 w-48" />
                        <Skeleton className="h-4 w-64" />
                    </div>
                </div>
            </CardHeader>
        </Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-32 rounded-xl" />
            ))}
        </div>
    </div>
);

const Page: NextPage = () => {
    const { data: session, isPending } = authClient.useSession();

    const user = session?.user;
    const role: UserRole = user?.role && user.role in navigationByRole ? (user.role as UserRole) : "user";
    const groups = navigationByRole[role];

    const userAvatarUrl = user?.image ? avatarUrl(user.id, user.image) : undefined;

    return (
        <div className="flex flex-1 flex-col">
            <AppSidebarHeader title="Dashboard" />
            {isPending || !user ? (
                <DashboardSkeleton />
            ) : (
                <div className="flex flex-1 flex-col gap-6 p-4">
                    <Card className="bg-gradient-to-br from-primary/10 via-card to-card">
                        <CardHeader>
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center gap-4">
                                    <Avatar size="lg" className="size-12">
                                        <AvatarImage alt={user.name} src={userAvatarUrl} />
                                        <AvatarFallback className="text-base">
                                            {user.name[0]?.toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex min-w-0 flex-col gap-1">
                                        <CardTitle className="truncate text-xl">Welcome, {user.name}</CardTitle>
                                        <CardDescription className="truncate">{user.email}</CardDescription>
                                    </div>
                                </div>
                                <Badge variant="secondary" className="w-fit">
                                    {roleLabels[role] ?? role}
                                </Badge>
                            </div>
                        </CardHeader>
                    </Card>

                    {groups.length === 0 ? (
                        <Empty className="border">
                            <EmptyHeader>
                                <EmptyMedia variant="icon">
                                    <Sparkles />
                                </EmptyMedia>
                                <EmptyTitle>No quick actions yet</EmptyTitle>
                                <EmptyDescription>
                                    Your account does not have any management pages yet. Check back later or contact an
                                    administrator.
                                </EmptyDescription>
                            </EmptyHeader>
                        </Empty>
                    ) : (
                        groups.map(group => (
                            <section key={group.title} className="flex flex-col gap-3">
                                <h2 className="text-sm font-medium text-muted-foreground">{group.title}</h2>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                    {group.items.map(item => (
                                        <Link key={item.href} href={item.href} className="group/action block">
                                            <Card className="h-full transition-colors group-hover/action:bg-muted/50 group-hover/action:ring-primary/40">
                                                <CardHeader>
                                                    <div className="flex items-start gap-3">
                                                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                                            <item.icon className="size-4" />
                                                        </div>
                                                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                                                            <CardTitle className="flex items-center gap-1">
                                                                <span className="truncate">{item.title}</span>
                                                                <ArrowRight className="size-4 shrink-0 opacity-0 transition-opacity group-hover/action:opacity-100" />
                                                            </CardTitle>
                                                            <CardDescription>{item.description}</CardDescription>
                                                        </div>
                                                    </div>
                                                </CardHeader>
                                            </Card>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

export default Page;
