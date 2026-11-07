"use client";

import { CheckCircle2, Eye, Headphones, MapPin, MoreHorizontal, XCircle } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import type { PoiSubmission } from "@/hooks/use-submissions";
import { avatarUrl } from "@/lib/utils";

import { SubmissionStatusBadge } from "./submission-dialogs";

export type SubmissionAction = "view" | "approve" | "reject";

type SubmissionsTableProps = {
    submissions: PoiSubmission[];
    isLoading: boolean;
    isAdmin: boolean;
    onAction: (action: SubmissionAction, submission: PoiSubmission) => void;
};

const SubmissionsTable = ({ submissions, isLoading, isAdmin, onAction }: SubmissionsTableProps) => {
    const colCount = isAdmin ? 6 : 5;

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Point of Interest</TableHead>
                    {isAdmin && <TableHead>Owner</TableHead>}
                    <TableHead>Engagement</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Admin Note</TableHead>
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
                                <div className="flex flex-col gap-1.5">
                                    <Skeleton className="h-3 w-40" />
                                    <Skeleton className="h-3 w-28" />
                                </div>
                            </TableCell>
                            {isAdmin && (
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <Skeleton className="size-8 rounded-full" />
                                        <Skeleton className="h-3 w-28" />
                                    </div>
                                </TableCell>
                            )}
                            <TableCell>
                                <Skeleton className="h-3 w-32" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-5 w-20 rounded-full" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-3 w-36" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="ml-auto size-7 rounded-lg" />
                            </TableCell>
                        </TableRow>
                    ))
                ) : submissions.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={colCount} className="h-56">
                            <Empty>
                                <EmptyHeader>
                                    <EmptyMedia variant="icon">
                                        <MapPin />
                                    </EmptyMedia>
                                    <EmptyTitle>No submissions found</EmptyTitle>
                                    <EmptyDescription>
                                        {isAdmin
                                            ? "There are no POI activation requests matching your current filter."
                                            : "You have not submitted any POI activation requests yet."}
                                    </EmptyDescription>
                                </EmptyHeader>
                            </Empty>
                        </TableCell>
                    </TableRow>
                ) : (
                    submissions.map(submission => {
                        const { owner, poi } = submission;
                        const ownerImage = owner?.image ? avatarUrl(owner.id, String(owner.image)) : undefined;
                        const noteText =
                            typeof submission.adminNote === "string" && submission.adminNote.trim()
                                ? submission.adminNote
                                : "—";

                        return (
                            <TableRow key={submission.id}>
                                <TableCell>
                                    <div className="flex min-w-0 flex-col">
                                        <span className="truncate font-medium">{poi?.name ?? "Unknown POI"}</span>
                                        <span className="truncate font-mono text-xs text-muted-foreground">
                                            {submission.id.slice(0, 8)}...
                                        </span>
                                    </div>
                                </TableCell>
                                {isAdmin && (
                                    <TableCell>
                                        {owner ? (
                                            <div className="flex items-center gap-3">
                                                <Avatar>
                                                    <AvatarImage alt={owner.name} src={ownerImage} />
                                                    <AvatarFallback>
                                                        {owner.name[0]?.toUpperCase() ?? "O"}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="flex min-w-0 flex-col">
                                                    <span className="truncate font-medium">{owner.name}</span>
                                                    <span className="truncate text-xs text-muted-foreground">
                                                        {owner.id.slice(0, 8)}...
                                                    </span>
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="text-muted-foreground">—</span>
                                        )}
                                    </TableCell>
                                )}
                                <TableCell>
                                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                        <span>{poi?.visitCount ?? 0} visits</span>
                                        <span>·</span>
                                        <span className="flex items-center gap-1">
                                            <Headphones className="size-3" />
                                            {poi?.listenCount ?? 0} listens
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <SubmissionStatusBadge status={submission.status} />
                                </TableCell>
                                <TableCell className="max-w-xs">
                                    <span className="line-clamp-2 text-sm text-muted-foreground">{noteText}</span>
                                </TableCell>
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger
                                            render={
                                                <Button
                                                    variant="ghost"
                                                    size="icon-sm"
                                                    aria-label="Open submission actions"
                                                />
                                            }
                                        >
                                            <MoreHorizontal />
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-48">
                                            <DropdownMenuItem onClick={() => onAction("view", submission)}>
                                                <Eye />
                                                View details
                                            </DropdownMenuItem>
                                            {isAdmin && (
                                                <>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem
                                                        disabled={submission.status === "approved"}
                                                        onClick={() => onAction("approve", submission)}
                                                    >
                                                        <CheckCircle2 />
                                                        Approve submission
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        variant="destructive"
                                                        disabled={submission.status === "rejected"}
                                                        onClick={() => onAction("reject", submission)}
                                                    >
                                                        <XCircle />
                                                        Reject submission
                                                    </DropdownMenuItem>
                                                </>
                                            )}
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

export default SubmissionsTable;
