"use client";

import {
    Bell,
    Check,
    CheckCheck,
    ChevronLeft,
    ChevronRight,
    Eye,
    MapPin,
    Radio,
    RefreshCw,
    Search,
} from "lucide-react";
import type { NextPage } from "next";
import { useMemo, useState } from "react";

import { SubmissionStatusBadge } from "@/app/dashboard/submissions/_components/submission-dialogs";
import AppSidebarHeader from "@/components/app-sidebar-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
    type OwnerNotification,
    useMarkAllNotificationsAsRead,
    useMarkNotificationAsRead,
    useOwnerNotificationEvents,
    useOwnerNotifications,
} from "@/hooks/use-notifications";
import { useSubmissionById } from "@/hooks/use-submissions";
import authClient from "@/lib/auth-client";
import { cn, formatDateTime } from "@/lib/utils";

type ReadFilter = "all" | "unread" | "read";

const readFilterOptions = [
    { value: "all", label: "All notifications" },
    { value: "unread", label: "Unread only" },
    { value: "read", label: "Read only" },
] as const;

const pageSizeOptions = [
    { value: "10", label: "10" },
    { value: "20", label: "20" },
    { value: "50", label: "50" },
] as const;

const NotificationSubmissionDialog = ({
    notification,
    onClose,
}: {
    notification: OwnerNotification;
    onClose: () => void;
}) => {
    const submissionQuery = useSubmissionById(notification.submissionId);
    const submission = submissionQuery.data;

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Bell className="size-4 text-primary" />
                        Notification details
                    </DialogTitle>
                    <DialogDescription>{formatDateTime(notification.createdAt)}</DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-4 text-sm">
                    <div className="rounded-lg border bg-muted/30 p-3">
                        <span className="text-xs text-muted-foreground">Message</span>
                        <p className="mt-1 font-medium">{notification.message}</p>
                    </div>

                    {typeof notification.adminNote === "string" && notification.adminNote.trim() && (
                        <div className="rounded-lg border bg-muted/20 p-3">
                            <span className="text-xs text-muted-foreground">Admin note</span>
                            <p className="mt-1">{notification.adminNote}</p>
                        </div>
                    )}

                    <div className="flex flex-col gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                            Linked submission ({notification.submissionId.slice(0, 8)}...)
                        </span>
                        {submissionQuery.isLoading ? (
                            <Skeleton className="h-20 w-full rounded-lg" />
                        ) : submission ? (
                            <div className="flex flex-col gap-2 rounded-lg border p-3">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-1.5 font-medium">
                                        <MapPin className="size-4 text-primary" />
                                        {submission.poi?.name}
                                    </span>
                                    <SubmissionStatusBadge status={submission.status} />
                                </div>
                                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                    <span>{submission.poi?.visitCount ?? 0} visits</span>
                                    <span>·</span>
                                    <span>{submission.poi?.listenCount ?? 0} listens</span>
                                </div>
                            </div>
                        ) : (
                            <div className="rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground">
                                Submission ID: {notification.submissionId}
                            </div>
                        )}
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const Page: NextPage = () => {
    const { data: session } = authClient.useSession();
    const userId = session?.user.id;

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState("");
    const [readFilter, setReadFilter] = useState<ReadFilter>("all");
    const [selectedNotification, setSelectedNotification] = useState<OwnerNotification | null>(null);

    const notificationsQuery = useOwnerNotifications(
        {
            limit: pageSize,
            offset: (page - 1) * pageSize,
        },
        userId,
    );
    const { connected } = useOwnerNotificationEvents(true, userId);

    const markAsRead = useMarkNotificationAsRead();
    const markAllAsRead = useMarkAllNotificationsAsRead();

    const notifications = notificationsQuery.data ?? [];
    const unreadCount = useMemo(() => notifications.filter(item => !item.isRead).length, [notifications]);

    const filteredNotifications = useMemo(() => {
        const query = search.trim().toLowerCase();

        return notifications.filter(item => {
            if (readFilter === "unread" && item.isRead) {
                return false;
            }

            if (readFilter === "read" && !item.isRead) {
                return false;
            }

            if (!query) {
                return true;
            }

            const note = typeof item.adminNote === "string" ? item.adminNote.toLowerCase() : "";

            return (
                item.message.toLowerCase().includes(query) ||
                note.includes(query) ||
                item.submissionId.toLowerCase().includes(query)
            );
        });
    }, [notifications, readFilter, search]);

    const handleInspectNotification = (notification: OwnerNotification) => {
        setSelectedNotification(notification);

        if (!notification.isRead) {
            markAsRead.mutate(notification.id);
        }
    };

    const hasNextPage = notifications.length >= pageSize;

    return (
        <div className="flex flex-1 flex-col">
            <AppSidebarHeader title="Notification">
                <Badge variant="outline" className="hidden sm:inline-flex">
                    <Radio className={connected ? "text-emerald-500" : "text-muted-foreground"} />
                    {connected ? "Live updates" : "Stream idle"}
                </Badge>
                <Button
                    size="sm"
                    variant="outline"
                    disabled={unreadCount === 0 || markAllAsRead.isPending}
                    onClick={() => markAllAsRead.mutate()}
                >
                    {markAllAsRead.isPending ? <Spinner data-icon="inline-start" /> : <CheckCheck />}
                    Mark all as read
                </Button>
            </AppSidebarHeader>

            <div className="flex flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="border-b">
                        <CardTitle>All notifications</CardTitle>
                        <CardDescription>
                            Read the latest updates and feedback from the admin team regarding your POI submissions.
                        </CardDescription>
                        <CardAction>
                            <div className="flex items-center gap-2">
                                {unreadCount > 0 && <Badge variant="default">{unreadCount} unread</Badge>}
                                <Badge variant="secondary">{filteredNotifications.length} shown</Badge>
                            </div>
                        </CardAction>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
                            <div className="relative min-w-0 flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="pl-8"
                                    placeholder="Search by message, admin note, or submission ID..."
                                    value={search}
                                    onChange={event => setSearch(event.target.value)}
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    value={readFilter}
                                    onValueChange={value => setReadFilter((value as ReadFilter | null) ?? "all")}
                                    items={readFilterOptions}
                                >
                                    <SelectTrigger size="sm" className="w-40">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {readFilterOptions.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {(search !== "" || readFilter !== "all") && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                            setSearch("");
                                            setReadFilter("all");
                                        }}
                                    >
                                        Clear
                                    </Button>
                                )}
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Refresh notifications"
                                    onClick={() => notificationsQuery.refetch()}
                                    disabled={notificationsQuery.isFetching}
                                >
                                    <RefreshCw className={notificationsQuery.isFetching ? "animate-spin" : undefined} />
                                </Button>
                            </div>
                        </div>

                        {notificationsQuery.isError && (
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                <span>Failed to load notifications.</span>
                                <Button variant="ghost" size="sm" onClick={() => notificationsQuery.refetch()}>
                                    Retry
                                </Button>
                            </div>
                        )}

                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Message</TableHead>
                                    <TableHead>Admin Note</TableHead>
                                    <TableHead>Received</TableHead>
                                    <TableHead className="w-32 text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {notificationsQuery.isLoading ? (
                                    Array.from({ length: 5 }).map((_, index) => (
                                        <TableRow key={index}>
                                            <TableCell>
                                                <Skeleton className="h-5 w-16 rounded-full" />
                                            </TableCell>
                                            <TableCell>
                                                <Skeleton className="h-3 w-64" />
                                            </TableCell>
                                            <TableCell>
                                                <Skeleton className="h-3 w-40" />
                                            </TableCell>
                                            <TableCell>
                                                <Skeleton className="h-3 w-28" />
                                            </TableCell>
                                            <TableCell>
                                                <Skeleton className="ml-auto h-7 w-20 rounded-lg" />
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : filteredNotifications.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-56">
                                            <Empty>
                                                <EmptyHeader>
                                                    <EmptyMedia variant="icon">
                                                        <Bell />
                                                    </EmptyMedia>
                                                    <EmptyTitle>No notifications</EmptyTitle>
                                                    <EmptyDescription>
                                                        You will receive notifications here when an administrator
                                                        reviews your POI submissions.
                                                    </EmptyDescription>
                                                </EmptyHeader>
                                            </Empty>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredNotifications.map(notification => {
                                        const noteText =
                                            typeof notification.adminNote === "string" && notification.adminNote.trim()
                                                ? notification.adminNote
                                                : "—";

                                        return (
                                            <TableRow
                                                key={notification.id}
                                                className={cn(!notification.isRead && "bg-primary/5")}
                                            >
                                                <TableCell>
                                                    {notification.isRead ? (
                                                        <Badge variant="outline">Read</Badge>
                                                    ) : (
                                                        <Badge variant="default">Unread</Badge>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col gap-0.5">
                                                        <span
                                                            className={cn(
                                                                "text-sm",
                                                                !notification.isRead && "font-semibold",
                                                            )}
                                                        >
                                                            {notification.message}
                                                        </span>
                                                        <span className="font-mono text-xs text-muted-foreground">
                                                            Submission: {notification.submissionId.slice(0, 8)}...
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="max-w-xs">
                                                    <span className="line-clamp-2 text-sm text-muted-foreground">
                                                        {noteText}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="text-muted-foreground">
                                                    {formatDateTime(notification.createdAt)}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex items-center justify-end gap-1">
                                                        {!notification.isRead && (
                                                            <Button
                                                                variant="ghost"
                                                                size="icon-sm"
                                                                aria-label="Mark as read"
                                                                title="Mark as read"
                                                                disabled={markAsRead.isPending}
                                                                onClick={() => markAsRead.mutate(notification.id)}
                                                            >
                                                                <Check />
                                                            </Button>
                                                        )}
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleInspectNotification(notification)}
                                                        >
                                                            <Eye />
                                                            View
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>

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
                                    disabled={page <= 1 || notificationsQuery.isFetching}
                                >
                                    <ChevronLeft />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Next page"
                                    onClick={() => setPage(current => current + 1)}
                                    disabled={!hasNextPage || notificationsQuery.isFetching}
                                >
                                    {notificationsQuery.isFetching ? <Spinner /> : <ChevronRight />}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {selectedNotification && (
                <NotificationSubmissionDialog
                    notification={selectedNotification}
                    onClose={() => setSelectedNotification(null)}
                />
            )}
        </div>
    );
};

export default Page;
