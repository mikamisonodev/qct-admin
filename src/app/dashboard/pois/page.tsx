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
    type PoiItem,
    useCreatePoi,
    useDeletePoi,
    useOwnerPois,
    usePoiTranslationEvents,
    useRequestPoiActivation,
    useUpdatePoi,
} from "@/hooks/use-pois";
import authClient from "@/lib/auth-client";

import { CreatePoiDialog, EditPoiDialog, PoiDetailDialog } from "./_components/poi-dialogs";
import PoisTable, { type PoiAction } from "./_components/pois-table";

type DialogState =
    | { type: "create" }
    | { type: "view"; poi: PoiItem }
    | { type: "edit"; poi: PoiItem }
    | { type: "delete"; poi: PoiItem }
    | { type: "request-activation"; poi: PoiItem }
    | null;

type PoiFilterStatus = "all" | "active" | "pending" | "inactive";

const statusFilterOptions = [
    { value: "all", label: "All statuses" },
    { value: "active", label: "Active" },
    { value: "pending", label: "Pending review" },
    { value: "inactive", label: "Inactive" },
] as const;

const pageSizeOptions = [
    { value: "10", label: "10" },
    { value: "20", label: "20" },
    { value: "50", label: "50" },
] as const;

const Page: NextPage = () => {
    const { data: session } = authClient.useSession();
    const userId = session?.user.id;

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<PoiFilterStatus>("all");
    const [dialog, setDialog] = useState<DialogState>(null);

    const poisQuery = useOwnerPois({
        limit: pageSize,
        offset: (page - 1) * pageSize,
    });
    const { eventsByPoiId, connected } = usePoiTranslationEvents(true);

    const createPoi = useCreatePoi();
    const updatePoi = useUpdatePoi();
    const deletePoi = useDeletePoi();
    const requestActivation = useRequestPoiActivation(userId);

    const filteredPois = useMemo(() => {
        const list = poisQuery.data ?? [];
        const query = search.trim().toLowerCase();

        return list.filter(item => {
            if (statusFilter === "active" && !item.isActive) {
                return false;
            }

            if (statusFilter === "pending" && (!item.activationRequest || item.isActive)) {
                return false;
            }

            if (statusFilter === "inactive" && (item.isActive || item.activationRequest)) {
                return false;
            }

            if (!query) {
                return true;
            }

            return (
                item.name.toLowerCase().includes(query) ||
                (item.description?.toLowerCase().includes(query) ?? false) ||
                (item.menu?.name.toLowerCase().includes(query) ?? false) ||
                (item.menu?.address.toLowerCase().includes(query) ?? false)
            );
        });
    }, [poisQuery.data, search, statusFilter]);

    const closeDialog = () => setDialog(null);

    const handleAction = (action: PoiAction, poi: PoiItem) => {
        switch (action) {
            case "view":
                setDialog({ type: "view", poi });
                break;
            case "edit":
                setDialog({ type: "edit", poi });
                break;
            case "delete":
                setDialog({ type: "delete", poi });
                break;
            case "request-activation":
                setDialog({ type: "request-activation", poi });
                break;
        }
    };

    const hasNextPage = (poisQuery.data?.length ?? 0) >= pageSize;

    return (
        <div className="flex flex-1 flex-col">
            <AppSidebarHeader title="My POIs">
                <Badge variant="outline" className="hidden sm:inline-flex">
                    <Radio className={connected ? "text-emerald-500" : "text-muted-foreground"} />
                    {connected ? "Audio stream live" : "Audio stream idle"}
                </Badge>
                <Button size="sm" onClick={() => setDialog({ type: "create" })}>
                    <Plus />
                    New POI
                </Button>
            </AppSidebarHeader>

            <div className="flex flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="border-b">
                        <CardTitle>All points of interest</CardTitle>
                        <CardDescription>
                            Manage the places you own, upload images, configure geofences, and request activation.
                        </CardDescription>
                        <CardAction>
                            <Badge variant="secondary">{filteredPois.length} shown</Badge>
                        </CardAction>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
                            <div className="relative min-w-0 flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="pl-8"
                                    placeholder="Search by POI name, description, or linked menu..."
                                    value={search}
                                    onChange={event => setSearch(event.target.value)}
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    value={statusFilter}
                                    onValueChange={value => setStatusFilter((value as PoiFilterStatus | null) ?? "all")}
                                    items={statusFilterOptions}
                                >
                                    <SelectTrigger size="sm" className="w-36">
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
                                    aria-label="Refresh POIs"
                                    onClick={() => poisQuery.refetch()}
                                    disabled={poisQuery.isFetching}
                                >
                                    <RefreshCw className={poisQuery.isFetching ? "animate-spin" : undefined} />
                                </Button>
                            </div>
                        </div>

                        {poisQuery.isError && (
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                <span>Failed to load points of interest.</span>
                                <Button variant="ghost" size="sm" onClick={() => poisQuery.refetch()}>
                                    Retry
                                </Button>
                            </div>
                        )}

                        <PoisTable
                            pois={filteredPois}
                            isLoading={poisQuery.isLoading}
                            translationEvents={eventsByPoiId}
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
                                    disabled={page <= 1 || poisQuery.isFetching}
                                >
                                    <ChevronLeft />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Next page"
                                    onClick={() => setPage(current => current + 1)}
                                    disabled={!hasNextPage || poisQuery.isFetching}
                                >
                                    {poisQuery.isFetching ? <Spinner /> : <ChevronRight />}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {dialog?.type === "create" && (
                <CreatePoiDialog
                    onClose={closeDialog}
                    isPending={createPoi.isPending}
                    onSubmit={values => createPoi.mutate(values, { onSuccess: closeDialog })}
                />
            )}

            {dialog?.type === "edit" && (
                <EditPoiDialog
                    poi={dialog.poi}
                    onClose={closeDialog}
                    isPending={updatePoi.isPending}
                    onSubmit={values => updatePoi.mutate(values, { onSuccess: closeDialog })}
                />
            )}

            {dialog?.type === "view" && (
                <PoiDetailDialog
                    poi={dialog.poi}
                    onClose={closeDialog}
                    isRequestingActivation={requestActivation.isPending}
                    onRequestActivation={poi =>
                        requestActivation.mutate(poi.id, {
                            onSuccess: closeDialog,
                        })
                    }
                />
            )}

            {dialog?.type === "request-activation" && (
                <ConfirmActionDialog
                    open
                    title="Request POI activation"
                    description={
                        <>
                            Submit <strong>{dialog.poi.name}</strong> to the administrator team for review and public
                            activation?
                        </>
                    }
                    confirmLabel="Submit request"
                    isPending={requestActivation.isPending}
                    onOpenChange={open => !open && closeDialog()}
                    onConfirm={() => requestActivation.mutate(dialog.poi.id, { onSuccess: closeDialog })}
                />
            )}

            {dialog?.type === "delete" && (
                <ConfirmActionDialog
                    open
                    title="Delete POI"
                    description={
                        <>
                            This permanently deletes <strong>{dialog.poi.name}</strong> and its localized audio files.
                            This action cannot be undone.
                        </>
                    }
                    confirmLabel="Delete POI"
                    destructive
                    isPending={deletePoi.isPending}
                    onOpenChange={open => !open && closeDialog()}
                    onConfirm={() => deletePoi.mutate(dialog.poi.id, { onSuccess: closeDialog })}
                />
            )}
        </div>
    );
};

export default Page;
