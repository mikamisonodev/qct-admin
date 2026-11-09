"use client";

import {
    ArrowUpRight,
    BarChart3,
    Calendar,
    ChevronLeft,
    ChevronRight,
    Eye,
    Globe,
    Headphones,
    MapPin,
    Radio,
    RefreshCw,
    TrendingUp,
    UtensilsCrossed,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { TranslationStatusBadge } from "@/app/dashboard/menus/_components/menu-dialogs";
import { PoiActiveBadge } from "@/app/dashboard/pois/_components/poi-dialogs";
import AppSidebarHeader from "@/components/app-sidebar-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
    type AnalyticsPeriod,
    useMenuVisitAnalytics,
    usePoiListenAnalytics,
    usePoiVisitAnalytics,
} from "@/hooks/use-analytics";
import { useMenuById, useMenuRoomJoinedCount, useOwnerMenus } from "@/hooks/use-menus";
import { type PoiLanguage, useOwnerPois } from "@/hooks/use-pois";
import { menuImageUrl, poiImageUrl } from "@/lib/utils";

import {
    findPeakBucket,
    LANGUAGE_LABELS,
    LANGUAGE_SHORT_LABELS,
    PoiLanguageBreakdownCard,
    PoiListenAnalyticsChartCard,
    PoiVisitVsListenChartCard,
    VisitAnalyticsChartCard,
} from "./_components/analytics-charts";

type AnalyticsTab = "poi" | "menu";

const periodOptions = [
    { value: "day", label: "Day (Hourly)" },
    { value: "month", label: "Month (Daily)" },
    { value: "year", label: "Year (Monthly)" },
] as const;

const monthOptions = [
    { value: "1", label: "January" },
    { value: "2", label: "February" },
    { value: "3", label: "March" },
    { value: "4", label: "April" },
    { value: "5", label: "May" },
    { value: "6", label: "June" },
    { value: "7", label: "July" },
    { value: "8", label: "August" },
    { value: "9", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
] as const;

const MONTH_NAMES = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
];

const padTwo = (value: number) => String(value).padStart(2, "0");

const toIsoDateString = (year: number, month: number, day: number) => `${year}-${padTwo(month)}-${padTwo(day)}`;

const getTodayParts = () => {
    const now = new Date();
    return {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        day: now.getDate(),
    };
};

export const AnalyticsPageSkeleton = () => (
    <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-24 rounded-xl" />
            ))}
        </div>
        <Skeleton className="h-28 rounded-xl" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Skeleton className="h-96 rounded-xl" />
            <Skeleton className="h-96 rounded-xl" />
        </div>
    </div>
);

const AnalyticsContent = () => {
    const today = useMemo(() => getTodayParts(), []);

    const [activeTab, setActiveTab] = useState<AnalyticsTab>("poi");
    const [selectedPoiId, setSelectedPoiId] = useState<string>("");
    const [selectedMenuId, setSelectedMenuId] = useState<string>("");
    const [period, setPeriod] = useState<AnalyticsPeriod>("day");
    const [year, setYear] = useState<number>(today.year);
    const [month, setMonth] = useState<number>(today.month);
    const [day, setDay] = useState<number>(today.day);
    const [languageFilter, setLanguageFilter] = useState<PoiLanguage | "all">("all");

    const yearOptions = useMemo(() => {
        const baseYear = today.year;
        const years: { value: string; label: string }[] = [];
        for (let y = baseYear - 5; y <= baseYear + 1; y++) {
            years.push({ value: String(y), label: String(y) });
        }
        return years;
    }, [today.year]);

    const poisQuery = useOwnerPois({ limit: 100, offset: 0 });
    const menusQuery = useOwnerMenus({ limit: 100, offset: 0 });

    const pois = useMemo(() => poisQuery.data ?? [], [poisQuery.data]);
    const menus = useMemo(() => menusQuery.data ?? [], [menusQuery.data]);

    const effectivePoiId = useMemo(() => {
        if (selectedPoiId && pois.some(item => item.id === selectedPoiId)) {
            return selectedPoiId;
        }

        return pois[0]?.id ?? "";
    }, [pois, selectedPoiId]);

    const effectiveMenuId = useMemo(() => {
        if (selectedMenuId && menus.some(item => item.id === selectedMenuId)) {
            return selectedMenuId;
        }

        return menus[0]?.id ?? "";
    }, [menus, selectedMenuId]);

    const selectedPoi = useMemo(() => pois.find(item => item.id === effectivePoiId) ?? null, [effectivePoiId, pois]);
    const selectedMenu = useMemo(
        () => menus.find(item => item.id === effectiveMenuId) ?? null,
        [effectiveMenuId, menus],
    );

    const dateString = useMemo(() => toIsoDateString(year, month, day), [day, month, year]);

    const analyticsTimeParams = useMemo(() => {
        if (period === "day") {
            return {
                period,
                date: dateString,
                year,
                month,
                day,
            };
        }

        if (period === "month") {
            return {
                period,
                year,
                month,
            };
        }

        return {
            period,
            year,
        };
    }, [dateString, day, month, period, year]);

    const poiVisitQuery = usePoiVisitAnalytics(effectivePoiId || null, {
        ...analyticsTimeParams,
        enabled: activeTab === "poi" && Boolean(effectivePoiId),
    });

    const poiListenQuery = usePoiListenAnalytics(effectivePoiId || null, {
        ...analyticsTimeParams,
        language: languageFilter === "all" ? undefined : languageFilter,
        enabled: activeTab === "poi" && Boolean(effectivePoiId),
    });

    const menuVisitQuery = useMenuVisitAnalytics(effectiveMenuId || null, {
        ...analyticsTimeParams,
        enabled: activeTab === "menu" && Boolean(effectiveMenuId),
    });

    const menuDetailQuery = useMenuById(activeTab === "menu" && effectiveMenuId ? effectiveMenuId : null);
    const { joinedCount } = useMenuRoomJoinedCount(activeTab === "menu" && effectiveMenuId ? effectiveMenuId : null);

    const portfolioStats = useMemo(() => {
        const activePois = pois.filter(item => item.isActive).length;
        const totalPoiVisits = pois.reduce((sum, item) => sum + (item.visitCount ?? 0), 0);
        const totalMenuVisits = menus.reduce((sum, item) => sum + (item.visitCount ?? 0), 0);

        return {
            totalPois: pois.length,
            activePois,
            totalPoiVisits,
            totalMenus: menus.length,
            totalMenuVisits,
        };
    }, [menus, pois]);

    const poiOptions = useMemo(
        () =>
            pois.map(item => ({
                value: item.id,
                label: item.menu?.name ? `${item.name} (${item.menu.name})` : item.name,
            })),
        [pois],
    );

    const menuOptions = useMemo(
        () =>
            menus.map(item => ({
                value: item.id,
                label: `${item.name} (${item.address})`,
            })),
        [menus],
    );

    const periodDisplayLabel = useMemo(() => {
        if (period === "day") {
            const parsed = new Date(year, month - 1, day);
            if (!Number.isNaN(parsed.getTime())) {
                return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(parsed);
            }
            return dateString;
        }

        if (period === "month") {
            return `${MONTH_NAMES[month - 1] ?? `Month ${month}`} ${year}`;
        }

        return `Year ${year}`;
    }, [dateString, day, month, period, year]);

    const handleShiftPeriod = (direction: -1 | 1) => {
        if (period === "day") {
            const current = new Date(year, month - 1, day);
            current.setDate(current.getDate() + direction);
            setYear(current.getFullYear());
            setMonth(current.getMonth() + 1);
            setDay(current.getDate());
            return;
        }

        if (period === "month") {
            const current = new Date(year, month - 1 + direction, 1);
            setYear(current.getFullYear());
            setMonth(current.getMonth() + 1);
            return;
        }

        setYear(prev => prev + direction);
    };

    const handleResetToCurrent = () => {
        const current = getTodayParts();
        setYear(current.year);
        setMonth(current.month);
        setDay(current.day);
    };

    const handleDateInputChange = (value: string) => {
        if (!value) {
            return;
        }

        const parts = value.split("-").map(Number);
        if (parts.length === 3 && !parts.some(Number.isNaN)) {
            setYear(parts[0]);
            setMonth(parts[1]);
            setDay(parts[2]);
        }
    };

    const handleRefresh = () => {
        poisQuery.refetch();
        menusQuery.refetch();

        if (activeTab === "poi") {
            poiVisitQuery.refetch();
            poiListenQuery.refetch();
        } else {
            menuVisitQuery.refetch();
            menuDetailQuery.refetch();
        }
    };

    const isFetching =
        poisQuery.isFetching ||
        menusQuery.isFetching ||
        (activeTab === "poi"
            ? poiVisitQuery.isFetching || poiListenQuery.isFetching
            : menuVisitQuery.isFetching || menuDetailQuery.isFetching);

    const topLanguageInPeriod = useMemo(() => {
        const list = poiListenQuery.data?.localizations ?? [];
        if (!list.length) {
            return null;
        }

        const sorted = [...list].sort((a, b) => b.totalCount - a.totalCount || b.allTimeCount - a.allTimeCount);
        const top = sorted[0];
        if (!top || (top.totalCount === 0 && top.allTimeCount === 0)) {
            return null;
        }

        return top;
    }, [poiListenQuery.data?.localizations]);

    const poiPeakVisitBucket = useMemo(() => findPeakBucket(poiVisitQuery.data?.data ?? []), [poiVisitQuery.data]);
    const menuPeakVisitBucket = useMemo(() => findPeakBucket(menuVisitQuery.data?.data ?? []), [menuVisitQuery.data]);

    const firstPoiImage = selectedPoi?.images?.[0] ? poiImageUrl(selectedPoi.images[0]) : undefined;
    const selectedMenuImage =
        typeof selectedMenu?.image === "string" && selectedMenu.image ? menuImageUrl(selectedMenu.image) : undefined;

    return (
        <div className="flex flex-1 flex-col">
            <AppSidebarHeader title="Analytics">
                <Badge variant="outline" className="hidden sm:inline-flex">
                    <Calendar className="size-3.5 text-muted-foreground" />
                    {periodDisplayLabel}
                </Badge>
                <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isFetching}>
                    <RefreshCw className={isFetching ? "animate-spin" : undefined} />
                    Refresh
                </Button>
            </AppSidebarHeader>

            <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Card size="sm">
                        <CardHeader>
                            <CardDescription className="flex items-center justify-between">
                                <span>Owned POIs</span>
                                <MapPin className="size-4 text-muted-foreground" />
                            </CardDescription>
                            <CardTitle className="text-2xl font-semibold tabular-nums">
                                {poisQuery.isLoading ? (
                                    <Skeleton className="h-7 w-16" />
                                ) : (
                                    portfolioStats.totalPois.toLocaleString()
                                )}
                            </CardTitle>
                            <span className="text-xs text-muted-foreground">
                                {portfolioStats.activePois} active ·{" "}
                                {Math.max(0, portfolioStats.totalPois - portfolioStats.activePois)} inactive
                            </span>
                        </CardHeader>
                    </Card>

                    <Card size="sm">
                        <CardHeader>
                            <CardDescription className="flex items-center justify-between">
                                <span>Total POI Visits</span>
                                <Eye className="size-4 text-muted-foreground" />
                            </CardDescription>
                            <CardTitle className="text-2xl font-semibold tabular-nums">
                                {poisQuery.isLoading ? (
                                    <Skeleton className="h-7 w-20" />
                                ) : (
                                    portfolioStats.totalPoiVisits.toLocaleString()
                                )}
                            </CardTitle>
                            <span className="text-xs text-muted-foreground">
                                Cumulative visits across all your POIs
                            </span>
                        </CardHeader>
                    </Card>

                    <Card size="sm">
                        <CardHeader>
                            <CardDescription className="flex items-center justify-between">
                                <span>Owned Menus</span>
                                <UtensilsCrossed className="size-4 text-muted-foreground" />
                            </CardDescription>
                            <CardTitle className="text-2xl font-semibold tabular-nums">
                                {menusQuery.isLoading ? (
                                    <Skeleton className="h-7 w-16" />
                                ) : (
                                    portfolioStats.totalMenus.toLocaleString()
                                )}
                            </CardTitle>
                            <span className="text-xs text-muted-foreground">Restaurant & dish menus managed</span>
                        </CardHeader>
                    </Card>

                    <Card size="sm">
                        <CardHeader>
                            <CardDescription className="flex items-center justify-between">
                                <span>Total Menu Visits</span>
                                <TrendingUp className="size-4 text-muted-foreground" />
                            </CardDescription>
                            <CardTitle className="text-2xl font-semibold tabular-nums">
                                {menusQuery.isLoading ? (
                                    <Skeleton className="h-7 w-20" />
                                ) : (
                                    portfolioStats.totalMenuVisits.toLocaleString()
                                )}
                            </CardTitle>
                            <span className="text-xs text-muted-foreground">Cumulative QR & digital menu opens</span>
                        </CardHeader>
                    </Card>
                </div>

                <Card>
                    <CardContent className="flex flex-col gap-4">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex flex-wrap items-center gap-2">
                                <div className="flex items-center gap-1 rounded-lg border bg-muted/30 p-1">
                                    <Button
                                        variant={activeTab === "poi" ? "default" : "ghost"}
                                        size="sm"
                                        onClick={() => setActiveTab("poi")}
                                    >
                                        <MapPin />
                                        POI Analytics
                                    </Button>
                                    <Button
                                        variant={activeTab === "menu" ? "default" : "ghost"}
                                        size="sm"
                                        onClick={() => setActiveTab("menu")}
                                    >
                                        <UtensilsCrossed />
                                        Menu Analytics
                                    </Button>
                                </div>

                                {activeTab === "poi" ? (
                                    <Select
                                        value={effectivePoiId}
                                        onValueChange={value => setSelectedPoiId(value ?? "")}
                                        items={poiOptions}
                                        disabled={poiOptions.length === 0}
                                    >
                                        <SelectTrigger className="w-64 sm:w-72">
                                            <SelectValue placeholder="Select a point of interest" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {poiOptions.map(option => (
                                                <SelectItem key={option.value} value={option.value}>
                                                    {option.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                ) : (
                                    <Select
                                        value={effectiveMenuId}
                                        onValueChange={value => setSelectedMenuId(value ?? "")}
                                        items={menuOptions}
                                        disabled={menuOptions.length === 0}
                                    >
                                        <SelectTrigger className="w-64 sm:w-72">
                                            <SelectValue placeholder="Select a menu" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {menuOptions.map(option => (
                                                <SelectItem key={option.value} value={option.value}>
                                                    {option.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    value={period}
                                    onValueChange={value => setPeriod((value as AnalyticsPeriod | null) ?? "day")}
                                    items={periodOptions}
                                >
                                    <SelectTrigger className="w-40">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {periodOptions.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                <div className="flex items-center gap-1.5">
                                    <Button
                                        variant="outline"
                                        size="icon-sm"
                                        aria-label="Previous period"
                                        onClick={() => handleShiftPeriod(-1)}
                                    >
                                        <ChevronLeft />
                                    </Button>

                                    {period === "day" && (
                                        <Input
                                            type="date"
                                            value={dateString}
                                            onChange={event => handleDateInputChange(event.target.value)}
                                            className="w-40"
                                        />
                                    )}

                                    {period === "month" && (
                                        <>
                                            <Select
                                                value={String(month)}
                                                onValueChange={value => setMonth(Number(value ?? today.month))}
                                                items={monthOptions}
                                            >
                                                <SelectTrigger className="w-36">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {monthOptions.map(option => (
                                                        <SelectItem key={option.value} value={option.value}>
                                                            {option.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <Select
                                                value={String(year)}
                                                onValueChange={value => setYear(Number(value ?? today.year))}
                                                items={yearOptions}
                                            >
                                                <SelectTrigger className="w-24">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {yearOptions.map(option => (
                                                        <SelectItem key={option.value} value={option.value}>
                                                            {option.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </>
                                    )}

                                    {period === "year" && (
                                        <Select
                                            value={String(year)}
                                            onValueChange={value => setYear(Number(value ?? today.year))}
                                            items={yearOptions}
                                        >
                                            <SelectTrigger className="w-28">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {yearOptions.map(option => (
                                                    <SelectItem key={option.value} value={option.value}>
                                                        {option.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    )}

                                    <Button
                                        variant="outline"
                                        size="icon-sm"
                                        aria-label="Next period"
                                        onClick={() => handleShiftPeriod(1)}
                                    >
                                        <ChevronRight />
                                    </Button>
                                </div>

                                <Button variant="ghost" size="sm" onClick={handleResetToCurrent}>
                                    {period === "day" ? "Today" : period === "month" ? "This month" : "This year"}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {activeTab === "poi" ? (
                    poisQuery.isLoading ? (
                        <AnalyticsPageSkeleton />
                    ) : !selectedPoi ? (
                        <Card>
                            <CardContent className="py-12">
                                <Empty>
                                    <EmptyHeader>
                                        <EmptyMedia variant="icon">
                                            <MapPin />
                                        </EmptyMedia>
                                        <EmptyTitle>No points of interest yet</EmptyTitle>
                                        <EmptyDescription>
                                            Create a point of interest in My POIs to start tracking visits and audio
                                            guide listens.
                                        </EmptyDescription>
                                    </EmptyHeader>
                                    <Button render={<Link href="/dashboard/pois" />} nativeButton={false} size="sm">
                                        Go to My POIs
                                        <ArrowUpRight />
                                    </Button>
                                </Empty>
                            </CardContent>
                        </Card>
                    ) : (
                        <>
                            <Card size="sm" className="bg-muted/20">
                                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex items-center gap-3">
                                        {firstPoiImage ? (
                                            /* eslint-disable-next-line @next/next/no-img-element */
                                            <img
                                                src={firstPoiImage}
                                                alt={selectedPoi.name}
                                                className="size-12 shrink-0 rounded-lg border object-cover"
                                            />
                                        ) : (
                                            <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                                                <MapPin className="size-5" />
                                            </div>
                                        )}
                                        <div className="flex min-w-0 flex-col gap-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="truncate text-base font-semibold">
                                                    {selectedPoi.name}
                                                </span>
                                                <PoiActiveBadge
                                                    isActive={selectedPoi.isActive}
                                                    activationRequest={selectedPoi.activationRequest}
                                                />
                                                <TranslationStatusBadge status={selectedPoi.audioStatus} />
                                            </div>
                                            <span className="truncate text-xs text-muted-foreground">
                                                Linked menu: {selectedPoi.menu?.name ?? "—"} · Geofence{" "}
                                                {selectedPoi.geofenceRadius}m · Priority P{selectedPoi.audioPriority}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {selectedPoi.menu?.id && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                    setSelectedMenuId(selectedPoi.menu.id);
                                                    setActiveTab("menu");
                                                }}
                                            >
                                                <UtensilsCrossed />
                                                Menu analytics
                                            </Button>
                                        )}
                                        <Button variant="ghost" size="sm" render={<Link href="/dashboard/pois" />}>
                                            Manage POIs
                                            <ArrowUpRight />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>

                            {(poiVisitQuery.isError || poiListenQuery.isError) && (
                                <div className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                    <span>Failed to load analytics for {selectedPoi.name}.</span>
                                    <Button variant="ghost" size="sm" onClick={handleRefresh}>
                                        Retry
                                    </Button>
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                <Card size="sm">
                                    <CardHeader>
                                        <CardDescription className="flex items-center justify-between">
                                            <span>Visits in Period</span>
                                            <Eye className="size-4 text-primary" />
                                        </CardDescription>
                                        <CardTitle className="text-2xl font-semibold tabular-nums">
                                            {poiVisitQuery.isLoading ? (
                                                <Skeleton className="h-7 w-20" />
                                            ) : (
                                                (poiVisitQuery.data?.totalCount ?? 0).toLocaleString()
                                            )}
                                        </CardTitle>
                                        <span className="text-xs text-muted-foreground">
                                            {poiPeakVisitBucket
                                                ? `Peak at ${poiPeakVisitBucket.label} (${poiPeakVisitBucket.count} visits)`
                                                : `Filtered for ${periodDisplayLabel}`}
                                        </span>
                                    </CardHeader>
                                </Card>

                                <Card size="sm">
                                    <CardHeader>
                                        <CardDescription className="flex items-center justify-between">
                                            <span>All-Time POI Visits</span>
                                            <BarChart3 className="size-4 text-muted-foreground" />
                                        </CardDescription>
                                        <CardTitle className="text-2xl font-semibold tabular-nums">
                                            {poiVisitQuery.isLoading ? (
                                                <Skeleton className="h-7 w-20" />
                                            ) : (
                                                (
                                                    poiVisitQuery.data?.allTimeCount ??
                                                    selectedPoi.visitCount ??
                                                    0
                                                ).toLocaleString()
                                            )}
                                        </CardTitle>
                                        <span className="text-xs text-muted-foreground">
                                            Lifetime recorded visits for {selectedPoi.name}
                                        </span>
                                    </CardHeader>
                                </Card>

                                <Card size="sm">
                                    <CardHeader>
                                        <CardDescription className="flex items-center justify-between">
                                            <span>Audio Listens in Period</span>
                                            <Headphones className="size-4 text-primary" />
                                        </CardDescription>
                                        <CardTitle className="text-2xl font-semibold tabular-nums">
                                            {poiListenQuery.isLoading ? (
                                                <Skeleton className="h-7 w-20" />
                                            ) : (
                                                (poiListenQuery.data?.totalCount ?? 0).toLocaleString()
                                            )}
                                        </CardTitle>
                                        <span className="text-xs text-muted-foreground">
                                            {languageFilter === "all"
                                                ? `All languages · ${periodDisplayLabel}`
                                                : `${LANGUAGE_LABELS[languageFilter]} · ${periodDisplayLabel}`}
                                        </span>
                                    </CardHeader>
                                </Card>

                                <Card size="sm">
                                    <CardHeader>
                                        <CardDescription className="flex items-center justify-between">
                                            <span>All-Time Audio Listens</span>
                                            <Globe className="size-4 text-muted-foreground" />
                                        </CardDescription>
                                        <CardTitle className="text-2xl font-semibold tabular-nums">
                                            {poiListenQuery.isLoading ? (
                                                <Skeleton className="h-7 w-20" />
                                            ) : (
                                                (poiListenQuery.data?.allTimeCount ?? 0).toLocaleString()
                                            )}
                                        </CardTitle>
                                        <span className="text-xs text-muted-foreground">
                                            {topLanguageInPeriod
                                                ? `Top language: ${LANGUAGE_SHORT_LABELS[topLanguageInPeriod.language]} (${topLanguageInPeriod.totalCount} in period)`
                                                : "Across 5 localized audio guides"}
                                        </span>
                                    </CardHeader>
                                </Card>
                            </div>

                            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                                <VisitAnalyticsChartCard
                                    title="POI Visit Analytics"
                                    description={`Visitor traffic for ${selectedPoi.name}`}
                                    period={period}
                                    periodLabel={periodDisplayLabel}
                                    data={poiVisitQuery.data?.data ?? []}
                                    totalCount={poiVisitQuery.data?.totalCount ?? 0}
                                    allTimeCount={poiVisitQuery.data?.allTimeCount ?? selectedPoi.visitCount ?? 0}
                                    isLoading={poiVisitQuery.isLoading}
                                />

                                <PoiListenAnalyticsChartCard
                                    period={period}
                                    periodLabel={periodDisplayLabel}
                                    language={languageFilter}
                                    onLanguageChange={setLanguageFilter}
                                    data={poiListenQuery.data?.data ?? []}
                                    localizations={poiListenQuery.data?.localizations ?? []}
                                    totalCount={poiListenQuery.data?.totalCount ?? 0}
                                    allTimeCount={poiListenQuery.data?.allTimeCount ?? 0}
                                    isLoading={poiListenQuery.isLoading}
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                                <PoiVisitVsListenChartCard
                                    periodLabel={periodDisplayLabel}
                                    visitData={poiVisitQuery.data?.data ?? []}
                                    listenData={poiListenQuery.data?.data ?? []}
                                    totalVisits={poiVisitQuery.data?.totalCount ?? 0}
                                    totalListens={poiListenQuery.data?.totalCount ?? 0}
                                    isLoading={poiVisitQuery.isLoading || poiListenQuery.isLoading}
                                />

                                <PoiLanguageBreakdownCard
                                    localizations={poiListenQuery.data?.localizations ?? []}
                                    selectedLanguage={languageFilter}
                                    onSelectLanguage={setLanguageFilter}
                                    isLoading={poiListenQuery.isLoading}
                                />
                            </div>
                        </>
                    )
                ) : menusQuery.isLoading ? (
                    <AnalyticsPageSkeleton />
                ) : !selectedMenu ? (
                    <Card>
                        <CardContent className="py-12">
                            <Empty>
                                <EmptyHeader>
                                    <EmptyMedia variant="icon">
                                        <UtensilsCrossed />
                                    </EmptyMedia>
                                    <EmptyTitle>No menus yet</EmptyTitle>
                                    <EmptyDescription>
                                        Create a menu in My Menus to track QR code scans and visitor traffic.
                                    </EmptyDescription>
                                </EmptyHeader>
                                <Button render={<Link href="/dashboard/menus" />} nativeButton={false} size="sm">
                                    Go to My Menus
                                    <ArrowUpRight />
                                </Button>
                            </Empty>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <Card size="sm" className="bg-muted/20">
                            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center gap-3">
                                    {selectedMenuImage ? (
                                        /* eslint-disable-next-line @next/next/no-img-element */
                                        <img
                                            src={selectedMenuImage}
                                            alt={selectedMenu.name}
                                            className="size-12 shrink-0 rounded-lg border object-cover"
                                        />
                                    ) : (
                                        <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                                            <UtensilsCrossed className="size-5" />
                                        </div>
                                    )}
                                    <div className="flex min-w-0 flex-col gap-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="truncate text-base font-semibold">
                                                {selectedMenu.name}
                                            </span>
                                            <TranslationStatusBadge status={selectedMenu.translateStatus} />
                                            <Badge variant="outline">
                                                <Radio className="size-3 text-emerald-500" />
                                                {joinedCount ?? 0} live in room
                                            </Badge>
                                        </div>
                                        <span className="truncate text-xs text-muted-foreground">
                                            {selectedMenu.address}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        render={<Link href="/dashboard/menus" />}
                                        nativeButton={false}
                                    >
                                        Manage Menus
                                        <ArrowUpRight />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        {menuVisitQuery.isError && (
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                <span>Failed to load visit analytics for {selectedMenu.name}.</span>
                                <Button variant="ghost" size="sm" onClick={handleRefresh}>
                                    Retry
                                </Button>
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            <Card size="sm">
                                <CardHeader>
                                    <CardDescription className="flex items-center justify-between">
                                        <span>Menu Visits in Period</span>
                                        <Eye className="size-4 text-primary" />
                                    </CardDescription>
                                    <CardTitle className="text-2xl font-semibold tabular-nums">
                                        {menuVisitQuery.isLoading ? (
                                            <Skeleton className="h-7 w-20" />
                                        ) : (
                                            (menuVisitQuery.data?.totalCount ?? 0).toLocaleString()
                                        )}
                                    </CardTitle>
                                    <span className="text-xs text-muted-foreground">
                                        Filtered for {periodDisplayLabel}
                                    </span>
                                </CardHeader>
                            </Card>

                            <Card size="sm">
                                <CardHeader>
                                    <CardDescription className="flex items-center justify-between">
                                        <span>All-Time Menu Visits</span>
                                        <BarChart3 className="size-4 text-muted-foreground" />
                                    </CardDescription>
                                    <CardTitle className="text-2xl font-semibold tabular-nums">
                                        {menuVisitQuery.isLoading ? (
                                            <Skeleton className="h-7 w-20" />
                                        ) : (
                                            (
                                                menuVisitQuery.data?.allTimeCount ??
                                                selectedMenu.visitCount ??
                                                0
                                            ).toLocaleString()
                                        )}
                                    </CardTitle>
                                    <span className="text-xs text-muted-foreground">
                                        Lifetime visits for {selectedMenu.name}
                                    </span>
                                </CardHeader>
                            </Card>

                            <Card size="sm">
                                <CardHeader>
                                    <CardDescription className="flex items-center justify-between">
                                        <span>Peak Traffic Window</span>
                                        <TrendingUp className="size-4 text-emerald-500" />
                                    </CardDescription>
                                    <CardTitle className="text-2xl font-semibold tabular-nums">
                                        {menuVisitQuery.isLoading ? (
                                            <Skeleton className="h-7 w-24" />
                                        ) : menuPeakVisitBucket ? (
                                            menuPeakVisitBucket.label
                                        ) : (
                                            "—"
                                        )}
                                    </CardTitle>
                                    <span className="text-xs text-muted-foreground">
                                        {menuPeakVisitBucket
                                            ? `${menuPeakVisitBucket.count.toLocaleString()} visits at peak`
                                            : `No visits recorded in ${periodDisplayLabel}`}
                                    </span>
                                </CardHeader>
                            </Card>

                            <Card size="sm">
                                <CardHeader>
                                    <CardDescription className="flex items-center justify-between">
                                        <span>Live Room Visitors</span>
                                        <Radio className="size-4 text-emerald-500" />
                                    </CardDescription>
                                    <CardTitle className="text-2xl font-semibold tabular-nums">
                                        {(joinedCount ?? 0).toLocaleString()}
                                    </CardTitle>
                                    <span className="text-xs text-muted-foreground">
                                        Active visitors viewing {selectedMenu.name} right now
                                    </span>
                                </CardHeader>
                            </Card>
                        </div>

                        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                            <div className="xl:col-span-2">
                                <VisitAnalyticsChartCard
                                    title="Menu Visit Analytics"
                                    description={`Menu views & QR scans for ${selectedMenu.name}`}
                                    period={period}
                                    periodLabel={periodDisplayLabel}
                                    data={menuVisitQuery.data?.data ?? []}
                                    totalCount={menuVisitQuery.data?.totalCount ?? 0}
                                    allTimeCount={menuVisitQuery.data?.allTimeCount ?? selectedMenu.visitCount ?? 0}
                                    isLoading={menuVisitQuery.isLoading}
                                />
                            </div>

                            <Card>
                                <CardHeader className="border-b">
                                    <CardTitle className="flex items-center gap-2">
                                        <MapPin className="size-4 text-primary" />
                                        Linked POIs
                                    </CardTitle>
                                    <CardDescription>
                                        Points of interest connected to {selectedMenu.name}.
                                    </CardDescription>
                                    <CardAction>
                                        <Badge variant="secondary">
                                            {menuDetailQuery.data?.pois?.length ?? 0} linked
                                        </Badge>
                                    </CardAction>
                                </CardHeader>
                                <CardContent className="flex flex-col gap-3 pt-4">
                                    {menuDetailQuery.isLoading ? (
                                        <div className="flex flex-col gap-2">
                                            {Array.from({ length: 3 }).map((_, idx) => (
                                                <Skeleton key={idx} className="h-16 w-full rounded-lg" />
                                            ))}
                                        </div>
                                    ) : !menuDetailQuery.data?.pois || menuDetailQuery.data.pois.length === 0 ? (
                                        <Empty className="border py-8">
                                            <EmptyHeader>
                                                <EmptyMedia variant="icon">
                                                    <MapPin />
                                                </EmptyMedia>
                                                <EmptyTitle>No linked POIs</EmptyTitle>
                                                <EmptyDescription>
                                                    Link a point of interest to this menu in My POIs.
                                                </EmptyDescription>
                                            </EmptyHeader>
                                        </Empty>
                                    ) : (
                                        menuDetailQuery.data.pois.map(poi => (
                                            <div
                                                key={poi.id}
                                                className="flex items-center justify-between gap-3 rounded-lg border p-3"
                                            >
                                                <div className="flex min-w-0 flex-col gap-1">
                                                    <span className="truncate text-sm font-medium">{poi.name}</span>
                                                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                                        <span>{(poi.visitCount ?? 0).toLocaleString()} visits</span>
                                                        <span>·</span>
                                                        <span>{(poi.listenCount ?? 0).toLocaleString()} listens</span>
                                                    </div>
                                                </div>
                                                <Button
                                                    variant="outline"
                                                    size="xs"
                                                    onClick={() => {
                                                        setSelectedPoiId(poi.id);
                                                        setActiveTab("poi");
                                                    }}
                                                >
                                                    <BarChart3 />
                                                    Analyze
                                                </Button>
                                            </div>
                                        ))
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default AnalyticsContent;
