"use client";

import { BriefcaseBusiness, CheckCircle2, Eye, MoreHorizontal, Phone, XCircle } from "lucide-react";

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
import type { OwnerRegistration } from "@/hooks/use-owner-registrations";
import { avatarUrl, formatDate } from "@/lib/utils";

import { RegistrationStatusBadge } from "./registration-dialogs";

export type RegistrationAction = "view" | "approve" | "reject";

type RegistrationsTableProps = {
    registrations: OwnerRegistration[];
    isLoading: boolean;
    isAdmin: boolean;
    onAction: (action: RegistrationAction, registration: OwnerRegistration) => void;
};

const RegistrationsTable = ({ registrations, isLoading, isAdmin, onAction }: RegistrationsTableProps) => {
    const colCount = isAdmin ? 7 : 6;

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    {isAdmin && <TableHead>Applicant</TableHead>}
                    <TableHead>Business</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Admin Note</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead className="w-10 text-right">
                        <span className="sr-only">Actions</span>
                    </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {isLoading ? (
                    Array.from({ length: 5 }).map((_, index) => (
                        <TableRow key={index}>
                            {isAdmin && (
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <Skeleton className="size-8 rounded-full" />
                                        <Skeleton className="h-3 w-28" />
                                    </div>
                                </TableCell>
                            )}
                            <TableCell>
                                <div className="flex flex-col gap-1.5">
                                    <Skeleton className="h-3 w-36" />
                                    <Skeleton className="h-3 w-48" />
                                </div>
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-3 w-28" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-5 w-20 rounded-full" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-3 w-32" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-3 w-24" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="ml-auto size-7 rounded-lg" />
                            </TableCell>
                        </TableRow>
                    ))
                ) : registrations.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={colCount} className="h-56">
                            <Empty>
                                <EmptyHeader>
                                    <EmptyMedia variant="icon">
                                        <BriefcaseBusiness />
                                    </EmptyMedia>
                                    <EmptyTitle>No owner registrations found</EmptyTitle>
                                    <EmptyDescription>
                                        {isAdmin
                                            ? "Try changing the status filter or search query."
                                            : "You have not submitted any owner registration requests yet."}
                                    </EmptyDescription>
                                </EmptyHeader>
                            </Empty>
                        </TableCell>
                    </TableRow>
                ) : (
                    registrations.map(registration => {
                        const { owner } = registration;
                        const ownerImage = owner?.image ? avatarUrl(owner.id, String(owner.image)) : undefined;
                        const noteText =
                            typeof registration.adminNote === "string" && registration.adminNote.trim()
                                ? registration.adminNote
                                : "—";

                        return (
                            <TableRow key={registration.id}>
                                {isAdmin && (
                                    <TableCell>
                                        {owner ? (
                                            <div className="flex items-center gap-3">
                                                <Avatar>
                                                    <AvatarImage alt={owner.name} src={ownerImage} />
                                                    <AvatarFallback>
                                                        {owner.name[0]?.toUpperCase() ?? "U"}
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
                                    <div className="flex min-w-0 flex-col">
                                        <span className="truncate font-medium">{registration.businessName}</span>
                                        <span className="truncate text-xs text-muted-foreground">
                                            {registration.businessAddress}
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                        <Phone className="size-3.5 shrink-0" />
                                        <span>{registration.businessPhone}</span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <RegistrationStatusBadge status={registration.status} />
                                </TableCell>
                                <TableCell className="max-w-xs">
                                    <span className="line-clamp-2 text-sm text-muted-foreground">{noteText}</span>
                                </TableCell>
                                <TableCell className="text-muted-foreground">
                                    {formatDate(registration.createdAt)}
                                </TableCell>
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger
                                            render={
                                                <Button
                                                    variant="ghost"
                                                    size="icon-sm"
                                                    aria-label="Open registration actions"
                                                />
                                            }
                                        >
                                            <MoreHorizontal />
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-48">
                                            <DropdownMenuItem onClick={() => onAction("view", registration)}>
                                                <Eye />
                                                View details
                                            </DropdownMenuItem>
                                            {isAdmin && (
                                                <>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem
                                                        disabled={registration.status === "approved"}
                                                        onClick={() => onAction("approve", registration)}
                                                    >
                                                        <CheckCircle2 />
                                                        Approve registration
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        variant="destructive"
                                                        disabled={registration.status === "rejected"}
                                                        onClick={() => onAction("reject", registration)}
                                                    >
                                                        <XCircle />
                                                        Reject registration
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

export default RegistrationsTable;
