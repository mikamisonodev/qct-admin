"use client";

import { ChevronLeft, ChevronRight, Plus, RefreshCw, Search } from "lucide-react";
import type { NextPage } from "next";
import { useMemo, useState } from "react";

import AppSidebarHeader from "@/components/app-sidebar-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useOwnerNotifications } from "@/hooks/use-notifications";
import { useRequestPoiActivation } from "@/hooks/use-pois";
import {
    getSavedSubmissionIds,
    type PoiSubmission,
    saveSubmissionId,
    type SubmissionStatus,
    useApproveSubmission,
    useRejectSubmission,
    useSubmissions,
    useSubmissionsByIds,
} from "@/hooks/use-submissions";
import authClient from "@/lib/auth-client";

import {
    RequestPoiActivationDialog,
    ReviewSubmissionDialog,
    SubmissionDetailDialog,
} from "./_components/submission-dialogs";
import SubmissionsTable, { type SubmissionAction } from "./_components/submissions-table";

type DialogState =
    | { type: "request-activation" }
    | { type: "view"; submission: PoiSubmission }
    | { type: "approve"; submission: PoiSubmission }
    | { type: "reject"; submission: PoiSubmission }
    | null;

const statusFilterOptions = [
    { value: "all", label: "All statuses" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
] as const;

const pageSizeOptions = [
    { value: "10", label: "10" },
    { value: "20", label: "20" },
    { value: "50", label: "50" },
] as const;

const Page: NextPage = () => {
    const { data: session, isPending: isSessionPending } = authClient.useSession();
    const userId = session?.user.id;
    const isAdmin = session?.user.role === "admin";

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [statusFilter, setStatusFilter] = useState<SubmissionStatus | "all">("all");
    const [search, setSearch] = useState("");
    const [lookupId, setLookupId] = useState("");
    const [extraIds, setExtraIds] = useState<string[]>([]);
    const [dialog, setDialog] = useState<DialogState>(null);

    const savedIds = useMemo(
        () => Array.from(new Set([...extraIds, ...getSavedSubmissionIds(userId)])),
        [extraIds, userId],
    );

    const submissionsQuery = useSubmissions({
        limit: pageSize,
        offset: (page - 1) * pageSize,
        status: statusFilter,
        enabled: !isSessionPending && Boolean(session?.user),
    });

    const notificationsQuery = useOwnerNotifications(
        {
            limit: 50,
            offset: 0,
            enabled: !isSessionPending && Boolean(session?.user) && !isAdmin,
        },
        userId,
    );

    const trackedSubmissionIds = useMemo(() => {
        if (isAdmin) {
            return [];
        }

        const fromNotifications = (notificationsQuery.data ?? []).map(item => item.submissionId).filter(Boolean);

        return Array.from(new Set([...savedIds, ...fromNotifications]));
    }, [isAdmin, notificationsQuery.data, savedIds]);

    const savedSubmissionsQuery = useSubmissionsByIds(trackedSubmissionIds);

    const approveSubmission = useApproveSubmission();
    const rejectSubmission = useRejectSubmission();
    const requestActivation = useRequestPoiActivation(userId);

    const mergedSubmissions = useMemo(() => {
        const map = new Map<string, PoiSubmission>();

        for (const item of submissionsQuery.data ?? []) {
            map.set(item.id, item);
        }

        if (!isAdmin) {
            for (const item of savedSubmissionsQuery.data) {
                if (!map.has(item.id)) {
                    map.set(item.id, item);
                }
            }
        }

        const list = Array.from(map.values());
        const query = search.trim().toLowerCase();

        return list.filter(item => {
            if (statusFilter !== "all" && item.status !== statusFilter) {
                return false;
            }

            if (!query) {
                return true;
            }

            return (
                (item.poi?.name.toLowerCase().includes(query) ?? false) ||
                item.id.toLowerCase().includes(query) ||
                (item.owner?.name.toLowerCase().includes(query) ?? false)
            );
        });
    }, [isAdmin, savedSubmissionsQuery.data, search, statusFilter, submissionsQuery.data]);

    const closeDialog = () => setDialog(null);

    const handleAction = (action: SubmissionAction, submission: PoiSubmission) => {
        switch (action) {
            case "view":
                setDialog({ type: "view", submission });
                break;
            case "approve":
                setDialog({ type: "approve", submission });
                break;
            case "reject":
                setDialog({ type: "reject", submission });
                break;
        }
    };

    const handleLookupId = () => {
        const trimmed = lookupId.trim();

        if (!trimmed || !userId) {
            return;
        }

        saveSubmissionId(userId, trimmed);
        setExtraIds(prev => [trimmed, ...prev]);
        setLookupId("");
    };

    const isLoading = isAdmin
        ? submissionsQuery.isLoading
        : submissionsQuery.isLoading && savedSubmissionsQuery.isLoading;
    const isFetching = submissionsQuery.isFetching || savedSubmissionsQuery.isFetching;
    const hasNextPage = (submissionsQuery.data?.length ?? 0) >= pageSize;

    return (
        <div className="flex flex-1 flex-col">
            <AppSidebarHeader title={isAdmin ? "POIs Submissions" : "My Submissions"}>
                {!isAdmin && (
                    <Button size="sm" onClick={() => setDialog({ type: "request-activation" })}>
                        <Plus />
                        Request activation
                    </Button>
                )}
            </AppSidebarHeader>

            <div className="flex flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="border-b">
                        <CardTitle>
                            {isAdmin ? "All POI activation submissions" : "My POI activation requests"}
                        </CardTitle>
                        <CardDescription>
                            {isAdmin
                                ? "Review, approve, or reject POI activation submissions from POI owners."
                                : "Track the activation requests you have sent to the admin team."}
                        </CardDescription>
                        <CardAction>
                            <Badge variant="secondary">{mergedSubmissions.length} shown</Badge>
                        </CardAction>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
                            <div className="relative min-w-0 flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="pl-8"
                                    placeholder={
                                        isAdmin
                                            ? "Search by POI name, owner name, or submission ID..."
                                            : "Search by POI name or submission ID..."
                                    }
                                    value={search}
                                    onChange={event => setSearch(event.target.value)}
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    value={statusFilter}
                                    onValueChange={value => {
                                        setStatusFilter((value as SubmissionStatus | "all" | null) ?? "all");
                                        setPage(1);
                                    }}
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
                                            setPage(1);
                                        }}
                                    >
                                        Clear
                                    </Button>
                                )}
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Refresh submissions"
                                    onClick={() => {
                                        submissionsQuery.refetch();
                                        if (!isAdmin) {
                                            savedSubmissionsQuery.refetchAll();
                                        }
                                    }}
                                    disabled={isFetching}
                                >
                                    <RefreshCw className={isFetching ? "animate-spin" : undefined} />
                                </Button>
                            </div>
                        </div>

                        {!isAdmin && (
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                <Input
                                    placeholder="Have a submission UUID? Enter ID to inspect status..."
                                    value={lookupId}
                                    onChange={event => setLookupId(event.target.value)}
                                    className="sm:max-w-sm"
                                />
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleLookupId}
                                    disabled={!lookupId.trim()}
                                >
                                    Track by ID
                                </Button>
                            </div>
                        )}

                        {isAdmin && submissionsQuery.isError && (
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                <span>Failed to load POI activation submissions.</span>
                                <Button variant="ghost" size="sm" onClick={() => submissionsQuery.refetch()}>
                                    Retry
                                </Button>
                            </div>
                        )}

                        <SubmissionsTable
                            submissions={mergedSubmissions}
                            isLoading={isLoading}
                            isAdmin={isAdmin}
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
                                    disabled={page <= 1 || isFetching}
                                >
                                    <ChevronLeft />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Next page"
                                    onClick={() => setPage(current => current + 1)}
                                    disabled={!hasNextPage || isFetching}
                                >
                                    {isFetching ? <Spinner /> : <ChevronRight />}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {dialog?.type === "request-activation" && (
                <RequestPoiActivationDialog
                    onClose={closeDialog}
                    isPending={requestActivation.isPending}
                    onSubmit={poiId =>
                        requestActivation.mutate(poiId, {
                            onSuccess: data => {
                                if (data?.id) {
                                    setExtraIds(prev => [data.id, ...prev]);
                                }
                                closeDialog();
                            },
                        })
                    }
                />
            )}

            {dialog?.type === "view" && (
                <SubmissionDetailDialog
                    submission={dialog.submission}
                    isAdmin={isAdmin}
                    onClose={closeDialog}
                    onApprove={sub => setDialog({ type: "approve", submission: sub })}
                    onReject={sub => setDialog({ type: "reject", submission: sub })}
                />
            )}

            {dialog?.type === "approve" && (
                <ReviewSubmissionDialog
                    mode="approve"
                    submission={dialog.submission}
                    onClose={closeDialog}
                    isPending={approveSubmission.isPending}
                    onSubmit={adminNote =>
                        approveSubmission.mutate({ id: dialog.submission.id, adminNote }, { onSuccess: closeDialog })
                    }
                />
            )}

            {dialog?.type === "reject" && (
                <ReviewSubmissionDialog
                    mode="reject"
                    submission={dialog.submission}
                    onClose={closeDialog}
                    isPending={rejectSubmission.isPending}
                    onSubmit={adminNote =>
                        rejectSubmission.mutate({ id: dialog.submission.id, adminNote }, { onSuccess: closeDialog })
                    }
                />
            )}
        </div>
    );
};

export default Page;
