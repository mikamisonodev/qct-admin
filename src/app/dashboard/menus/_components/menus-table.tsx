"use client";

import { BarChart3, Eye, MapIcon, MapPin, MoreHorizontal, Pencil, QrCode, Trash2, UtensilsCrossed } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { MenuItem, MenuTranslationEvent } from "@/hooks/use-menus";
import { formatDate, menuImageUrl } from "@/lib/utils";

import { TranslationStatusBadge } from "./menu-dialogs";

export type MenuAction = "view" | "edit" | "qr" | "delete";

type MenusTableProps = {
    menus: MenuItem[];
    isLoading: boolean;
    translationEvents: Record<string, MenuTranslationEvent>;
    onAction: (action: MenuAction, menu: MenuItem) => void;
};

const MenusTable = ({ menus, isLoading, translationEvents, onAction }: MenusTableProps) => {
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Menu</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Visits</TableHead>
                    <TableHead>Translation</TableHead>
                    <TableHead>Updated</TableHead>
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
                                    <Skeleton className="size-10 rounded-lg" />
                                    <div className="flex flex-col gap-1.5">
                                        <Skeleton className="h-3 w-36" />
                                        <Skeleton className="h-3 w-48" />
                                    </div>
                                </div>
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-3 w-44" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-3 w-12" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-5 w-24 rounded-full" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-3 w-24" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="ml-auto size-7 rounded-lg" />
                            </TableCell>
                        </TableRow>
                    ))
                ) : menus.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={6} className="h-56">
                            <Empty>
                                <EmptyHeader>
                                    <EmptyMedia variant="icon">
                                        <MapIcon />
                                    </EmptyMedia>
                                    <EmptyTitle>No menus found</EmptyTitle>
                                    <EmptyDescription>
                                        Create your first menu so you can link points of interest to it.
                                    </EmptyDescription>
                                </EmptyHeader>
                            </Empty>
                        </TableCell>
                    </TableRow>
                ) : (
                    menus.map(menu => {
                        const imageUrl =
                            typeof menu.image === "string" && menu.image ? menuImageUrl(menu.image) : undefined;
                        const event = translationEvents[menu.id];
                        const effectiveStatus =
                            event?.type === "completed"
                                ? "completed"
                                : event?.type === "failed"
                                  ? "failed"
                                  : event?.type === "active" || event?.type === "progress"
                                    ? "processing"
                                    : menu.translateStatus;

                        return (
                            <TableRow key={menu.id}>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        {imageUrl ? (
                                            /* eslint-disable-next-line @next/next/no-img-element */
                                            <img
                                                src={imageUrl}
                                                alt={menu.name}
                                                className="size-10 shrink-0 rounded-lg border object-cover"
                                            />
                                        ) : (
                                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                                                <UtensilsCrossed className="size-4" />
                                            </div>
                                        )}
                                        <div className="flex min-w-0 flex-col">
                                            <span className="truncate font-medium">{menu.name}</span>
                                            <span className="max-w-xs truncate text-xs text-muted-foreground">
                                                {menu.description || "No description"}
                                            </span>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                        <MapPin className="size-3.5 shrink-0" />
                                        <span className="max-w-xs truncate">{menu.address}</span>
                                    </div>
                                </TableCell>
                                <TableCell className="tabular-nums">{menu.visitCount}</TableCell>
                                <TableCell>
                                    <div className="flex flex-col gap-1.5">
                                        <TranslationStatusBadge status={effectiveStatus} />
                                        {(event?.type === "active" || event?.type === "progress") && (
                                            <div className="flex flex-col gap-1">
                                                <Progress value={event.progress ?? 15} className="w-28" />
                                                <span className="text-[11px] text-muted-foreground">
                                                    {event.doneTranslationLanguage
                                                        ? `Translated ${event.doneTranslationLanguage.toUpperCase()} (${event.progress ?? 0}%)`
                                                        : `${event.progress ?? 0}%`}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell className="text-muted-foreground">
                                    {formatDate(menu.updatedAt ?? menu.createdAt)}
                                </TableCell>
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger
                                            render={
                                                <Button variant="ghost" size="icon-sm" aria-label="Open menu actions" />
                                            }
                                        >
                                            <MoreHorizontal />
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-48">
                                            <DropdownMenuItem onClick={() => onAction("view", menu)}>
                                                <Eye />
                                                View details & room
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                render={
                                                    <Link href={`/dashboard/analytics?tab=menu&menuId=${menu.id}`} />
                                                }
                                            >
                                                <BarChart3 />
                                                View analytics
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => onAction("edit", menu)}>
                                                <Pencil />
                                                Edit menu
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => onAction("qr", menu)}>
                                                <QrCode />
                                                Generate QR
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                variant="destructive"
                                                onClick={() => onAction("delete", menu)}
                                            >
                                                <Trash2 />
                                                Delete menu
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

export default MenusTable;
