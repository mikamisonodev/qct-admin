"use client";

import { BarChart3, Eye, MapPin, MoreHorizontal, Pencil, Send, Trash2, UtensilsCrossed } from "lucide-react";
import Link from "next/link";

import { TranslationStatusBadge } from "@/app/dashboard/menus/_components/menu-dialogs";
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
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { PoiItem, PoiTranslationEvent } from "@/hooks/use-pois";
import { poiImageUrl } from "@/lib/utils";

import { PoiActiveBadge } from "./poi-dialogs";

export type PoiAction = "view" | "edit" | "delete" | "request-activation";

type PoisTableProps = {
    pois: PoiItem[];
    isLoading: boolean;
    translationEvents: Record<string, PoiTranslationEvent>;
    onAction: (action: PoiAction, poi: PoiItem) => void;
};

const PoisTable = ({ pois, isLoading, translationEvents, onAction }: PoisTableProps) => {
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Point of Interest</TableHead>
                    <TableHead>Menu</TableHead>
                    <TableHead>Location & Geofence</TableHead>
                    <TableHead>Audio Guide</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Visits</TableHead>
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
                                <Skeleton className="h-3 w-32" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-3 w-36" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-5 w-24 rounded-full" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-5 w-20 rounded-full" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="h-3 w-12" />
                            </TableCell>
                            <TableCell>
                                <Skeleton className="ml-auto size-7 rounded-lg" />
                            </TableCell>
                        </TableRow>
                    ))
                ) : pois.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={7} className="h-56">
                            <Empty>
                                <EmptyHeader>
                                    <EmptyMedia variant="icon">
                                        <MapPin />
                                    </EmptyMedia>
                                    <EmptyTitle>No points of interest found</EmptyTitle>
                                    <EmptyDescription>
                                        Create a point of interest and request activation to make it visible to
                                        visitors.
                                    </EmptyDescription>
                                </EmptyHeader>
                            </Empty>
                        </TableCell>
                    </TableRow>
                ) : (
                    pois.map(poi => {
                        const firstImage = poi.images?.[0] ? poiImageUrl(poi.images[0]) : undefined;
                        const event = translationEvents[poi.id];
                        const effectiveAudioStatus =
                            event?.type === "completed"
                                ? "completed"
                                : event?.type === "failed"
                                  ? "failed"
                                  : event?.type === "active" || event?.type === "progress"
                                    ? "processing"
                                    : poi.audioStatus;
                        const canRequestActivation = !poi.isActive && !poi.activationRequest;

                        return (
                            <TableRow key={poi.id}>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        {firstImage ? (
                                            /* eslint-disable-next-line @next/next/no-img-element */
                                            <img
                                                src={firstImage}
                                                alt={poi.name}
                                                className="size-10 shrink-0 rounded-lg border object-cover"
                                            />
                                        ) : (
                                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                                                <MapPin className="size-4" />
                                            </div>
                                        )}
                                        <div className="flex min-w-0 flex-col">
                                            <div className="flex items-center gap-1.5">
                                                <span className="truncate font-medium">{poi.name}</span>
                                                {poi.images?.length > 1 && (
                                                    <Badge variant="secondary" className="text-[10px]">
                                                        +{poi.images.length - 1}
                                                    </Badge>
                                                )}
                                            </div>
                                            <span className="max-w-xs truncate text-xs text-muted-foreground">
                                                {poi.description || "No description"}
                                            </span>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex min-w-0 flex-col">
                                        <span className="flex items-center gap-1 truncate text-sm font-medium">
                                            <UtensilsCrossed className="size-3.5 shrink-0 text-muted-foreground" />
                                            {poi.menu?.name ?? "—"}
                                        </span>
                                        <span className="max-w-xs truncate text-xs text-muted-foreground">
                                            {poi.menu?.address ?? ""}
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col text-xs text-muted-foreground">
                                        <span className="font-mono">
                                            {poi.location?.y?.toFixed(4)}, {poi.location?.x?.toFixed(4)}
                                        </span>
                                        <span>
                                            {poi.geofenceRadius}m radius · Priority {poi.audioPriority}
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col gap-1.5">
                                        <TranslationStatusBadge status={effectiveAudioStatus} />
                                        {(event?.type === "active" || event?.type === "progress") && (
                                            <div className="flex flex-col gap-1">
                                                <Progress value={event.progress ?? 15} className="w-28" />
                                                <span className="text-[11px] text-muted-foreground">
                                                    {event.doneTranslationLanguage
                                                        ? `Audio ${event.doneTranslationLanguage.toUpperCase()} (${event.progress ?? 0}%)`
                                                        : `${event.progress ?? 0}%`}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <PoiActiveBadge isActive={poi.isActive} activationRequest={poi.activationRequest} />
                                </TableCell>
                                <TableCell className="tabular-nums">{poi.visitCount}</TableCell>
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger
                                            render={
                                                <Button variant="ghost" size="icon-sm" aria-label="Open POI actions" />
                                            }
                                        >
                                            <MoreHorizontal />
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-52">
                                            <DropdownMenuItem onClick={() => onAction("view", poi)}>
                                                <Eye />
                                                View details & audio
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                render={<Link href={`/dashboard/analytics?tab=poi&poiId=${poi.id}`} />}
                                            >
                                                <BarChart3 />
                                                View analytics
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => onAction("edit", poi)}>
                                                <Pencil />
                                                Edit POI
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                disabled={!canRequestActivation}
                                                onClick={() => onAction("request-activation", poi)}
                                            >
                                                <Send />
                                                Request activation
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                variant="destructive"
                                                onClick={() => onAction("delete", poi)}
                                            >
                                                <Trash2 />
                                                Delete POI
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

export default PoisTable;
