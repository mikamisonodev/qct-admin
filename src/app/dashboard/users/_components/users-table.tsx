"use client";

import {
    Ban,
    CircleCheck,
    KeyRound,
    LogOut,
    MoreHorizontal,
    Pencil,
    ShieldCheck,
    Trash2,
    UserCog,
    Users,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { roleLabels } from "@/configs/roles";
import type { AdminUser } from "@/hooks/use-admin-users";
import { avatarUrl } from "@/lib/utils";

export type UserAction =
    "edit" | "change-role" | "reset-password" | "revoke-sessions" | "ban" | "unban" | "impersonate" | "delete";

type UsersTableProps = {
    users: AdminUser[];
    isLoading: boolean;
    currentUserId?: string;
    onAction: (action: UserAction, user: AdminUser) => void;
};

const formatDate = (value: AdminUser["createdAt"]) => {
    const date = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(date);
};

const UsersTable = ({ users, isLoading, currentUserId, onAction }: UsersTableProps) => {
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="w-10 text-right">
                        <span className="sr-only">Actions</span>
                    </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {isLoading ? (
                    Array.from({ length: 5 }).map((_, index) => (
                        <TableRow key={index}>
                            <TableCell>
                                <div className="flex items-center gap-3">
                                    <Skeleton className="size-8 rounded-full" />
                                    <div className="flex flex-col gap-1.5">
                                        <Skeleton className="h-3 w-32" />
                                        <Skeleton className="h-3 w-44" />
                                    </div>
                                </div>
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-5 w-16 rounded-full" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-5 w-16 rounded-full" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-3 w-24" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="ml-auto size-7 rounded-lg" />
                            </TableCell>
                        </TableRow>
                    ))
                ) : users.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={5} className="h-56">
                            <Empty>
                                <EmptyHeader>
                                    <EmptyMedia variant="icon">
                                        <Users />
                                    </EmptyMedia>
                                    <EmptyTitle>No users found</EmptyTitle>
                                    <EmptyDescription>
                                        Try changing the search term or filters, or create a new user.
                                    </EmptyDescription>
                                </EmptyHeader>
                            </Empty>
                        </TableCell>
                    </TableRow>
                ) : (
                    users.map(user => {
                        const isSelf = user.id === currentUserId;
                        const roles = (user.role ?? "user").split(",").filter(Boolean);
                        const image = user.image ? avatarUrl(user.id, user.image) : undefined;

                        return (
                            <TableRow key={user.id}>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <Avatar>
                                            <AvatarImage alt={user.name} src={image} />
                                            <AvatarFallback>{user.name[0].toUpperCase()}</AvatarFallback>
                                        </Avatar>
                                        <div className="flex min-w-0 flex-col">
                                            <span className="truncate font-medium">
                                                {user.name}
                                                {isSelf && (
                                                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                                                        (you)
                                                    </span>
                                                )}
                                            </span>
                                            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-wrap items-center gap-1">
                                        {roles.map(role => (
                                            <Badge
                                                key={role}
                                                variant={
                                                    role === "admin"
                                                        ? "default"
                                                        : role === "poiOwner"
                                                          ? "secondary"
                                                          : "outline"
                                                }
                                            >
                                                {roleLabels[role] ?? role}
                                            </Badge>
                                        ))}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    {user.banned ? (
                                        <Badge variant="destructive" title={user.banReason ?? "This user is banned"}>
                                            Banned
                                        </Badge>
                                    ) : (
                                        <Badge
                                            variant="outline"
                                            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                        >
                                            <CircleCheck />
                                            Active
                                        </Badge>
                                    )}
                                </TableCell>
                                <TableCell className="text-muted-foreground">{formatDate(user.createdAt)}</TableCell>
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger
                                            render={
                                                <Button variant="ghost" size="icon-sm" aria-label="Open user actions" />
                                            }
                                        >
                                            <MoreHorizontal />
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-48">
                                            <DropdownMenuItem onClick={() => onAction("edit", user)}>
                                                <Pencil />
                                                Edit user
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => onAction("change-role", user)}>
                                                <ShieldCheck />
                                                Change role
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => onAction("reset-password", user)}>
                                                <KeyRound />
                                                Reset password
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => onAction("revoke-sessions", user)}>
                                                <LogOut />
                                                Revoke sessions
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            {user.banned ? (
                                                <DropdownMenuItem onClick={() => onAction("unban", user)}>
                                                    <CircleCheck />
                                                    Unban user
                                                </DropdownMenuItem>
                                            ) : (
                                                <DropdownMenuItem
                                                    variant="destructive"
                                                    disabled={isSelf}
                                                    onClick={() => onAction("ban", user)}
                                                >
                                                    <Ban />
                                                    Ban user
                                                </DropdownMenuItem>
                                            )}
                                            {!isSelf && !user.banned && (
                                                <DropdownMenuItem onClick={() => onAction("impersonate", user)}>
                                                    <UserCog />
                                                    Impersonate
                                                </DropdownMenuItem>
                                            )}
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                variant="destructive"
                                                disabled={isSelf}
                                                onClick={() => onAction("delete", user)}
                                            >
                                                <Trash2 />
                                                Delete user
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        );
                    })
                )}
            </TableBody>
        </Table>
    );
};

export default UsersTable;
