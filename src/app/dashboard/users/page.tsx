"use client";

import { ChevronLeft, ChevronRight, Plus, RefreshCw, Search } from "lucide-react";
import type { NextPage } from "next";
import { useEffect, useState } from "react";

import AppSidebarHeader from "@/components/app-sidebar-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { roleOptions } from "@/configs/roles";
import {
    type AdminUser,
    useAdminUsers,
    useBanAdminUser,
    useCreateAdminUser,
    useDeleteAdminUser,
    useImpersonateAdminUser,
    useRevokeAdminUserSessions,
    useSetAdminUserPassword,
    useSetAdminUserRole,
    useUnbanAdminUser,
    useUpdateAdminUser,
} from "@/hooks/use-admin-users";
import authClient from "@/lib/auth-client";

import {
    BanUserDialog,
    ChangeRoleDialog,
    ConfirmActionDialog,
    ResetPasswordDialog,
} from "./_components/user-action-dialogs";
import { CreateUserDialog, EditUserDialog } from "./_components/user-form-dialog";
import UsersTable, { type UserAction } from "./_components/users-table";

type DialogState =
    | { type: "create" }
    | { type: "edit"; user: AdminUser }
    | { type: "change-role"; user: AdminUser }
    | { type: "reset-password"; user: AdminUser }
    | { type: "ban"; user: AdminUser }
    | { type: "unban"; user: AdminUser }
    | { type: "revoke-sessions"; user: AdminUser }
    | { type: "delete"; user: AdminUser }
    | { type: "impersonate"; user: AdminUser }
    | null;

const searchFieldOptions = [
    { value: "email", label: "Email" },
    { value: "name", label: "Name" },
] as const;

const roleFilterOptions = [{ value: "all", label: "All roles" }, ...roleOptions];

const sortOptions = [
    { value: "createdAt:desc", label: "Newest first" },
    { value: "createdAt:asc", label: "Oldest first" },
    { value: "name:asc", label: "Name A-Z" },
    { value: "email:asc", label: "Email A-Z" },
] as const;

const pageSizeOptions = [
    { value: "10", label: "10" },
    { value: "20", label: "20" },
    { value: "50", label: "50" },
] as const;

const Page: NextPage = () => {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [searchField, setSearchField] = useState<"email" | "name">("email");
    const [roleFilter, setRoleFilter] = useState("all");
    const [sort, setSort] = useState("createdAt:desc");
    const [dialog, setDialog] = useState<DialogState>(null);

    const { data: session } = authClient.useSession();

    const [sortBy, sortDirection] = sort.split(":") as [string, "asc" | "desc"];

    const usersQuery = useAdminUsers({
        page,
        pageSize,
        search: debouncedSearch,
        searchField,
        role: roleFilter,
        sortBy,
        sortDirection,
    });

    const createUser = useCreateAdminUser();
    const updateUser = useUpdateAdminUser();
    const setRole = useSetAdminUserRole();
    const banUser = useBanAdminUser();
    const unbanUser = useUnbanAdminUser();
    const setPassword = useSetAdminUserPassword();
    const revokeSessions = useRevokeAdminUserSessions();
    const deleteUser = useDeleteAdminUser();
    const impersonateUser = useImpersonateAdminUser();

    const users = usersQuery.data?.users ?? [];
    const total = usersQuery.data?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    useEffect(() => {
        const timeout = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 350);

        return () => clearTimeout(timeout);
    }, [search]);

    const closeDialog = () => setDialog(null);

    const handleAction = (action: UserAction, user: AdminUser) => {
        switch (action) {
            case "edit":
                setDialog({ type: "edit", user });
                break;
            case "change-role":
                setDialog({ type: "change-role", user });
                break;
            case "reset-password":
                setDialog({ type: "reset-password", user });
                break;
            case "revoke-sessions":
                setDialog({ type: "revoke-sessions", user });
                break;
            case "ban":
                setDialog({ type: "ban", user });
                break;
            case "unban":
                setDialog({ type: "unban", user });
                break;
            case "impersonate":
                setDialog({ type: "impersonate", user });
                break;
            case "delete":
                setDialog({ type: "delete", user });
                break;
        }
    };

    return (
        <div className="flex flex-1 flex-col">
            <AppSidebarHeader title="Users">
                <Button size="sm" onClick={() => setDialog({ type: "create" })}>
                    <Plus />
                    New user
                </Button>
            </AppSidebarHeader>
            <div className="flex flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="border-b">
                        <CardTitle>All users</CardTitle>
                        <CardDescription>Manage accounts, roles, bans, passwords and sessions.</CardDescription>
                        <CardAction>
                            <Badge variant="secondary">{total} total</Badge>
                        </CardAction>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
                            <div className="relative min-w-0 flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="pl-8"
                                    placeholder={`Search by ${searchField}...`}
                                    value={search}
                                    onChange={event => setSearch(event.target.value)}
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    value={searchField}
                                    onValueChange={value => {
                                        setSearchField(value as "email" | "name");
                                        setPage(1);
                                    }}
                                    items={searchFieldOptions}
                                >
                                    <SelectTrigger size="sm" className="w-24">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {searchFieldOptions.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Select
                                    value={roleFilter}
                                    onValueChange={value => {
                                        setRoleFilter(value ?? "all");
                                        setPage(1);
                                    }}
                                    items={roleFilterOptions}
                                >
                                    <SelectTrigger size="sm" className="w-32">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {roleFilterOptions.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Select
                                    value={sort}
                                    onValueChange={value => setSort(value ?? "createdAt:desc")}
                                    items={sortOptions}
                                >
                                    <SelectTrigger size="sm" className="w-36">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {sortOptions.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {(search !== "" || roleFilter !== "all") && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                            setSearch("");
                                            setRoleFilter("all");
                                            setPage(1);
                                        }}
                                    >
                                        Clear
                                    </Button>
                                )}
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Refresh users"
                                    onClick={() => usersQuery.refetch()}
                                    disabled={usersQuery.isFetching}
                                >
                                    <RefreshCw className={usersQuery.isFetching ? "animate-spin" : undefined} />
                                </Button>
                            </div>
                        </div>

                        {usersQuery.isError && (
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                <span>{usersQuery.error.message}</span>
                                <Button variant="ghost" size="sm" onClick={() => usersQuery.refetch()}>
                                    Retry
                                </Button>
                            </div>
                        )}

                        <UsersTable
                            users={users}
                            isLoading={usersQuery.isLoading}
                            currentUserId={session?.user.id}
                            onAction={handleAction}
                        />

                        <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">Rows per page</span>
                                <Select
                                    value={String(pageSize)}
                                    onValueChange={value => {
                                        setPageSize(Number(value));
                                        setPage(1);
                                    }}
                                    items={pageSizeOptions}
                                >
                                    <SelectTrigger size="sm" className="w-16">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {pageSizeOptions.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">
                                    Page {page} of {totalPages}
                                </span>
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Previous page"
                                    onClick={() => setPage(current => Math.max(1, current - 1))}
                                    disabled={page <= 1 || usersQuery.isFetching}
                                >
                                    <ChevronLeft />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Next page"
                                    onClick={() => setPage(current => Math.min(totalPages, current + 1))}
                                    disabled={page >= totalPages || usersQuery.isFetching}
                                >
                                    {usersQuery.isFetching ? <Spinner /> : <ChevronRight />}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {dialog?.type === "create" && (
                <CreateUserDialog
                    onClose={closeDialog}
                    isPending={createUser.isPending}
                    onSubmit={values => createUser.mutate(values, { onSuccess: closeDialog })}
                />
            )}

            {dialog?.type === "edit" && (
                <EditUserDialog
                    user={dialog.user}
                    onClose={closeDialog}
                    isPending={updateUser.isPending}
                    onSubmit={values =>
                        updateUser.mutate({ userId: dialog.user.id, ...values }, { onSuccess: closeDialog })
                    }
                />
            )}

            {dialog?.type === "change-role" && (
                <ChangeRoleDialog
                    user={dialog.user}
                    onClose={closeDialog}
                    isPending={setRole.isPending}
                    onSubmit={role => setRole.mutate({ userId: dialog.user.id, role }, { onSuccess: closeDialog })}
                />
            )}

            {dialog?.type === "reset-password" && (
                <ResetPasswordDialog
                    user={dialog.user}
                    onClose={closeDialog}
                    isPending={setPassword.isPending}
                    onSubmit={newPassword =>
                        setPassword.mutate({ userId: dialog.user.id, newPassword }, { onSuccess: closeDialog })
                    }
                />
            )}

            {dialog?.type === "ban" && (
                <BanUserDialog
                    user={dialog.user}
                    onClose={closeDialog}
                    isPending={banUser.isPending}
                    onSubmit={values =>
                        banUser.mutate({ userId: dialog.user.id, ...values }, { onSuccess: closeDialog })
                    }
                />
            )}

            {dialog?.type === "unban" && (
                <ConfirmActionDialog
                    open
                    title="Unban user"
                    description={
                        <>
                            <strong>{dialog.user.name}</strong> will be able to sign in again.
                        </>
                    }
                    confirmLabel="Unban user"
                    isPending={unbanUser.isPending}
                    onOpenChange={open => !open && closeDialog()}
                    onConfirm={() => unbanUser.mutate({ userId: dialog.user.id }, { onSuccess: closeDialog })}
                />
            )}

            {dialog?.type === "revoke-sessions" && (
                <ConfirmActionDialog
                    open
                    title="Revoke sessions"
                    description={
                        <>
                            All active sessions for <strong>{dialog.user.name}</strong> will be signed out immediately.
                        </>
                    }
                    confirmLabel="Revoke sessions"
                    isPending={revokeSessions.isPending}
                    onOpenChange={open => !open && closeDialog()}
                    onConfirm={() => revokeSessions.mutate({ userId: dialog.user.id }, { onSuccess: closeDialog })}
                />
            )}

            {dialog?.type === "impersonate" && (
                <ConfirmActionDialog
                    open
                    title="Impersonate user"
                    description={
                        <>
                            You will be signed in as <strong>{dialog.user.name}</strong> until you stop impersonating.
                        </>
                    }
                    confirmLabel="Impersonate"
                    isPending={impersonateUser.isPending}
                    onOpenChange={open => !open && closeDialog()}
                    onConfirm={() => impersonateUser.mutate(dialog.user.id)}
                />
            )}

            {dialog?.type === "delete" && (
                <ConfirmActionDialog
                    open
                    title="Delete user"
                    description={
                        <>
                            This permanently deletes <strong>{dialog.user.name}</strong> and all of their sessions. This
                            action cannot be undone.
                        </>
                    }
                    confirmLabel="Delete user"
                    destructive
                    isPending={deleteUser.isPending}
                    onOpenChange={open => !open && closeDialog()}
                    onConfirm={() => deleteUser.mutate({ userId: dialog.user.id }, { onSuccess: closeDialog })}
                />
            )}
        </div>
    );
};

export default Page;
