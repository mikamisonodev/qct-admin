"use client";

import { ChevronLeft, ChevronRight, Plus, Radio, RefreshCw, Search } from "lucide-react";
import type { NextPage } from "next";
import { useMemo, useState } from "react";

import { ConfirmActionDialog } from "@/app/dashboard/users/_components/user-action-dialogs";
import AppSidebarHeader from "@/components/app-sidebar-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
    type MenuItem,
    type TranslationStatus,
    useCreateMenu,
    useDeleteMenu,
    useMenuTranslationEvents,
    useOwnerMenus,
    useUpdateMenu,
} from "@/hooks/use-menus";

import { CreateMenuDialog, EditMenuDialog, MenuDetailDialog, MenuQrDialog } from "./_components/menu-dialogs";
import MenusTable, { type MenuAction } from "./_components/menus-table";

type DialogState =
    | { type: "create" }
    | { type: "view"; menu: MenuItem }
    | { type: "edit"; menu: MenuItem }
    | { type: "qr"; menu: MenuItem }
    | { type: "delete"; menu: MenuItem }
    | null;

const statusFilterOptions = [
    { value: "all", label: "All translations" },
    { value: "completed", label: "Completed" },
    { value: "processing", label: "Processing" },
    { value: "waiting", label: "Waiting" },
    { value: "failed", label: "Failed" },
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
    const [statusFilter, setStatusFilter] = useState<TranslationStatus | "all">("all");
    const [dialog, setDialog] = useState<DialogState>(null);

    const menusQuery = useOwnerMenus({
        limit: pageSize,
        offset: (page - 1) * pageSize,
    });
    const { eventsByMenuId, connected } = useMenuTranslationEvents(true);

    const createMenu = useCreateMenu();
    const updateMenu = useUpdateMenu();
    const deleteMenu = useDeleteMenu();

    const filteredMenus = useMemo(() => {
        const list = menusQuery.data ?? [];
        const query = search.trim().toLowerCase();

        return list.filter(item => {
            if (statusFilter !== "all" && item.translateStatus !== statusFilter) {
                return false;
            }

            if (!query) {
                return true;
            }

            return (
                item.name.toLowerCase().includes(query) ||
                item.address.toLowerCase().includes(query) ||
                (item.description?.toLowerCase().includes(query) ?? false)
            );
        });
    }, [menusQuery.data, search, statusFilter]);

    const closeDialog = () => setDialog(null);

    const handleAction = (action: MenuAction, menu: MenuItem) => {
        switch (action) {
            case "view":
                setDialog({ type: "view", menu });
                break;
            case "edit":
                setDialog({ type: "edit", menu });
                break;
            case "qr":
                setDialog({ type: "qr", menu });
                break;
            case "delete":
                setDialog({ type: "delete", menu });
                break;
        }
    };

    const hasNextPage = (menusQuery.data?.length ?? 0) >= pageSize;

    return (
        <div className="flex flex-1 flex-col">
            <AppSidebarHeader title="My Menus">
                <Badge variant="outline" className="hidden sm:inline-flex">
                    <Radio className={connected ? "text-emerald-500" : "text-muted-foreground"} />
                    {connected ? "Translation stream live" : "Translation stream idle"}
                </Badge>
                <Button size="sm" onClick={() => setDialog({ type: "create" })}>
                    <Plus />
                    New menu
                </Button>
            </AppSidebarHeader>

            <div className="flex flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="border-b">
                        <CardTitle>All menus</CardTitle>
                        <CardDescription>
                            Create and update the menus and restaurant profiles shown to visitors.
                        </CardDescription>
                        <CardAction>
                            <Badge variant="secondary">{filteredMenus.length} shown</Badge>
                        </CardAction>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
                            <div className="relative min-w-0 flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="pl-8"
                                    placeholder="Search by menu name, address, or description..."
                                    value={search}
                                    onChange={event => setSearch(event.target.value)}
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    value={statusFilter}
                                    onValueChange={value =>
                                        setStatusFilter((value as TranslationStatus | "all" | null) ?? "all")
                                    }
                                    items={statusFilterOptions}
                                >
                                    <SelectTrigger size="sm" className="w-40">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {statusFilterOptions.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {(search !== "" || statusFilter !== "all") && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                            setSearch("");
                                            setStatusFilter("all");
                                        }}
                                    >
                                        Clear
                                    </Button>
                                )}
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Refresh menus"
                                    onClick={() => menusQuery.refetch()}
                                    disabled={menusQuery.isFetching}
                                >
                                    <RefreshCw className={menusQuery.isFetching ? "animate-spin" : undefined} />
                                </Button>
                            </div>
                        </div>

                        {menusQuery.isError && (
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                <span>Failed to load menus.</span>
                                <Button variant="ghost" size="sm" onClick={() => menusQuery.refetch()}>
                                    Retry
                                </Button>
                            </div>
                        )}

                        <MenusTable
                            menus={filteredMenus}
                            isLoading={menusQuery.isLoading}
                            translationEvents={eventsByMenuId}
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
                                <span className="text-sm text-muted-foreground">Page {page}</span>
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Previous page"
                                    onClick={() => setPage(current => Math.max(1, current - 1))}
                                    disabled={page <= 1 || menusQuery.isFetching}
                                >
                                    <ChevronLeft />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Next page"
                                    onClick={() => setPage(current => current + 1)}
                                    disabled={!hasNextPage || menusQuery.isFetching}
                                >
                                    {menusQuery.isFetching ? <Spinner /> : <ChevronRight />}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {dialog?.type === "create" && (
                <CreateMenuDialog
                    onClose={closeDialog}
                    isPending={createMenu.isPending}
                    onSubmit={values => createMenu.mutate(values, { onSuccess: closeDialog })}
                />
            )}

            {dialog?.type === "edit" && (
                <EditMenuDialog
                    menu={dialog.menu}
                    onClose={closeDialog}
                    isPending={updateMenu.isPending}
                    onSubmit={values => updateMenu.mutate(values, { onSuccess: closeDialog })}
                />
            )}

            {dialog?.type === "view" && <MenuDetailDialog menu={dialog.menu} onClose={closeDialog} />}

            {dialog?.type === "qr" && <MenuQrDialog menu={dialog.menu} onClose={closeDialog} />}

            {dialog?.type === "delete" && (
                <ConfirmActionDialog
                    open
                    title="Delete menu"
                    description={
                        <>
                            This permanently deletes <strong>{dialog.menu.name}</strong>. Make sure no active POIs
                            depend on this menu before deleting.
                        </>
                    }
                    confirmLabel="Delete menu"
                    destructive
                    isPending={deleteMenu.isPending}
                    onOpenChange={open => !open && closeDialog()}
                    onConfirm={() => deleteMenu.mutate(dialog.menu.id, { onSuccess: closeDialog })}
                />
            )}
        </div>
    );
};

export default Page;
