"use client";

import { BarChart3, Globe, Headphones, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    type ChartConfig,
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
} from "@/components/ui/chart";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { AnalyticsBucket, AnalyticsPeriod, PoiLanguageAnalytics } from "@/hooks/use-analytics";
import type { PoiLanguage } from "@/hooks/use-pois";
import { cn } from "@/lib/utils";

export const LANGUAGE_LABELS: Record<PoiLanguage, string> = {
    vi: "Vietnamese (VI)",
    en: "English (EN)",
    ja: "Japanese (JA)",
    ko: "Korean (KO)",
    "zh-CN": "Chinese (ZH-CN)",
};

export const LANGUAGE_SHORT_LABELS: Record<PoiLanguage, string> = {
    vi: "VI",
    en: "EN",
    ja: "JA",
    ko: "KO",
    "zh-CN": "ZH-CN",
};

export const ALL_POI_LANGUAGES: PoiLanguage[] = ["vi", "en", "ja", "ko", "zh-CN"];

const visitChartConfig = {
    count: {
        label: "Visits",
        theme: {
            light: "oklch(0.55 0.18 255)",
            dark: "oklch(0.68 0.17 255)",
        },
    },
} satisfies ChartConfig;

const listenSingleChartConfig = {
    count: {
        label: "Audio Listens",
        theme: {
            light: "oklch(0.58 0.16 165)",
            dark: "oklch(0.72 0.15 165)",
        },
    },
} satisfies ChartConfig;

const listenStackedChartConfig = {
    vi: {
        label: "Vietnamese (VI)",
        theme: {
            light: "oklch(0.58 0.19 255)",
            dark: "oklch(0.68 0.18 255)",
        },
    },
    en: {
        label: "English (EN)",
        theme: {
            light: "oklch(0.62 0.16 165)",
            dark: "oklch(0.72 0.15 165)",
        },
    },
    ja: {
        label: "Japanese (JA)",
        theme: {
            light: "oklch(0.65 0.18 45)",
            dark: "oklch(0.75 0.16 45)",
        },
    },
    ko: {
        label: "Korean (KO)",
        theme: {
            light: "oklch(0.58 0.2 300)",
            dark: "oklch(0.7 0.18 300)",
        },
    },
    "zh-CN": {
        label: "Chinese (ZH-CN)",
        theme: {
            light: "oklch(0.6 0.2 20)",
            dark: "oklch(0.72 0.18 20)",
        },
    },
} satisfies ChartConfig;

const comparisonChartConfig = {
    visits: {
        label: "Visits",
        theme: {
            light: "oklch(0.55 0.18 255)",
            dark: "oklch(0.68 0.17 255)",
        },
    },
    listens: {
        label: "Audio Listens",
        theme: {
            light: "oklch(0.58 0.16 165)",
            dark: "oklch(0.72 0.15 165)",
        },
    },
} satisfies ChartConfig;

const languageFilterOptions = [
    { value: "all", label: "All languages" },
    { value: "vi", label: "Vietnamese (VI)" },
    { value: "en", label: "English (EN)" },
    { value: "ja", label: "Japanese (JA)" },
    { value: "ko", label: "Korean (KO)" },
    { value: "zh-CN", label: "Chinese (ZH-CN)" },
] as const;

export const getPeriodGranularityLabel = (period: AnalyticsPeriod) => {
    if (period === "day") {
        return "Hourly breakdown (00:00 – 23:00)";
    }

    if (period === "month") {
        return "Daily breakdown across the month";
    }

    return "Monthly breakdown across the year";
};

export const findPeakBucket = (buckets: AnalyticsBucket[]): AnalyticsBucket | null => {
    if (!buckets || buckets.length === 0) {
        return null;
    }

    let peak: AnalyticsBucket | null = null;

    for (const bucket of buckets) {
        if (!peak || bucket.count > peak.count) {
            peak = bucket;
        }
    }

    if (!peak || peak.count === 0) {
        return null;
    }

    return peak;
};

type VisitAnalyticsChartCardProps = {
    title: string;
    description: string;
    period: AnalyticsPeriod;
    periodLabel: string;
    data: AnalyticsBucket[];
    totalCount: number;
    allTimeCount: number;
    isLoading: boolean;
};

export const VisitAnalyticsChartCard = ({
    title,
    description,
    period,
    periodLabel,
    data,
    totalCount,
    allTimeCount,
    isLoading,
}: VisitAnalyticsChartCardProps) => {
    const [chartType, setChartType] = useState<"bar" | "area">("bar");
    const peakBucket = useMemo(() => findPeakBucket(data), [data]);
    const averageCount = useMemo(() => {
        if (!data.length) {
            return 0;
        }

        return Number((totalCount / data.length).toFixed(1));
    }, [data.length, totalCount]);

    return (
        <Card>
            <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="size-4 text-primary" />
                    {title}
                </CardTitle>
                <CardDescription>
                    {description} · {getPeriodGranularityLabel(period)}
                </CardDescription>
                <CardAction>
                    <div className="flex items-center gap-1 rounded-lg border p-0.5">
                        <Button
                            variant={chartType === "bar" ? "secondary" : "ghost"}
                            size="xs"
                            onClick={() => setChartType("bar")}
                        >
                            Bar
                        </Button>
                        <Button
                            variant={chartType === "area" ? "secondary" : "ghost"}
                            size="xs"
                            onClick={() => setChartType("area")}
                        >
                            Area
                        </Button>
                    </div>
                </CardAction>
            </CardHeader>
            <CardContent className="pt-4">
                {isLoading ? (
                    <Skeleton className="h-72 w-full rounded-lg" />
                ) : data.length === 0 ? (
                    <Empty className="h-72 border">
                        <EmptyHeader>
                            <EmptyMedia variant="icon">
                                <BarChart3 />
                            </EmptyMedia>
                            <EmptyTitle>No visit data available</EmptyTitle>
                            <EmptyDescription>No time-bucket data was returned for {periodLabel}.</EmptyDescription>
                        </EmptyHeader>
                    </Empty>
                ) : (
                    <ChartContainer config={visitChartConfig} className="aspect-auto h-72 w-full">
                        {chartType === "bar" ? (
                            <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                                <CartesianGrid vertical={false} />
                                <XAxis
                                    dataKey="label"
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={8}
                                    minTickGap={16}
                                />
                                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
                                <ChartTooltip content={<ChartTooltipContent />} />
                                <Bar dataKey="count" fill="var(--color-count)" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        ) : (
                            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                                <CartesianGrid vertical={false} />
                                <XAxis
                                    dataKey="label"
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={8}
                                    minTickGap={16}
                                />
                                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
                                <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
                                <Area
                                    type="monotone"
                                    dataKey="count"
                                    stroke="var(--color-count)"
                                    fill="var(--color-count)"
                                    fillOpacity={0.2}
                                    strokeWidth={2}
                                />
                            </AreaChart>
                        )}
                    </ChartContainer>
                )}
            </CardContent>
            <CardFooter className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                <div className="flex flex-wrap items-center gap-4">
                    <span>
                        Period total:{" "}
                        <strong className="text-foreground tabular-nums">{totalCount.toLocaleString()}</strong>
                    </span>
                    <span>
                        All-time:{" "}
                        <strong className="text-foreground tabular-nums">{allTimeCount.toLocaleString()}</strong>
                    </span>
                    <span>
                        Avg / bucket: <strong className="text-foreground tabular-nums">{averageCount}</strong>
                    </span>
                </div>
                {peakBucket ? (
                    <span className="flex items-center gap-1 text-foreground">
                        <TrendingUp className="size-3.5 text-emerald-500" />
                        Peak at <strong>{peakBucket.label}</strong> ({peakBucket.count.toLocaleString()} visits)
                    </span>
                ) : (
                    <span>No peak activity in {periodLabel}</span>
                )}
            </CardFooter>
        </Card>
    );
};

type PoiListenAnalyticsChartCardProps = {
    period: AnalyticsPeriod;
    periodLabel: string;
    language: PoiLanguage | "all";
    onLanguageChange: (language: PoiLanguage | "all") => void;
    data: AnalyticsBucket[];
    localizations: PoiLanguageAnalytics[];
    totalCount: number;
    allTimeCount: number;
    isLoading: boolean;
};

export const PoiListenAnalyticsChartCard = ({
    period,
    periodLabel,
    language,
    onLanguageChange,
    data,
    localizations,
    totalCount,
    allTimeCount,
    isLoading,
}: PoiListenAnalyticsChartCardProps) => {
    const [stackedByLanguage, setStackedByLanguage] = useState(true);
    const peakBucket = useMemo(() => findPeakBucket(data), [data]);

    const stackedData = useMemo(() => {
        if (!data.length) {
            return [];
        }

        const languageBucketsMap = new Map<PoiLanguage, Map<number, number>>();

        for (const loc of localizations) {
            const bucketMap = new Map<number, number>();
            for (const item of loc.data ?? []) {
                bucketMap.set(item.time, item.count);
            }
            languageBucketsMap.set(loc.language, bucketMap);
        }

        return data.map(bucket => {
            const row: Record<string, string | number> = {
                time: bucket.time,
                label: bucket.label,
                total: bucket.count,
            };

            for (const lang of ALL_POI_LANGUAGES) {
                row[lang] = languageBucketsMap.get(lang)?.get(bucket.time) ?? 0;
            }

            return row;
        });
    }, [data, localizations]);

    const showStacked = language === "all" && stackedByLanguage && localizations.length > 0;

    return (
        <Card>
            <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2">
                    <Headphones className="size-4 text-primary" />
                    Audio Guide Listen Analytics
                </CardTitle>
                <CardDescription>
                    Localization audio playback frequency · {getPeriodGranularityLabel(period)}
                </CardDescription>
                <CardAction>
                    <div className="flex flex-wrap items-center gap-2">
                        {language === "all" && localizations.length > 0 && (
                            <div className="flex items-center gap-1 rounded-lg border p-0.5">
                                <Button
                                    variant={stackedByLanguage ? "secondary" : "ghost"}
                                    size="xs"
                                    onClick={() => setStackedByLanguage(true)}
                                >
                                    By language
                                </Button>
                                <Button
                                    variant={!stackedByLanguage ? "secondary" : "ghost"}
                                    size="xs"
                                    onClick={() => setStackedByLanguage(false)}
                                >
                                    Combined
                                </Button>
                            </div>
                        )}
                        <Select
                            value={language}
                            onValueChange={value => onLanguageChange((value as PoiLanguage | "all" | null) ?? "all")}
                            items={languageFilterOptions}
                        >
                            <SelectTrigger size="sm" className="w-40">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {languageFilterOptions.map(option => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </CardAction>
            </CardHeader>
            <CardContent className="pt-4">
                {isLoading ? (
                    <Skeleton className="h-72 w-full rounded-lg" />
                ) : data.length === 0 ? (
                    <Empty className="h-72 border">
                        <EmptyHeader>
                            <EmptyMedia variant="icon">
                                <Headphones />
                            </EmptyMedia>
                            <EmptyTitle>No audio listen data available</EmptyTitle>
                            <EmptyDescription>No audio playback data was returned for {periodLabel}.</EmptyDescription>
                        </EmptyHeader>
                    </Empty>
                ) : showStacked ? (
                    <ChartContainer config={listenStackedChartConfig} className="aspect-auto h-72 w-full">
                        <BarChart data={stackedData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
                            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <ChartLegend content={<ChartLegendContent />} />
                            {ALL_POI_LANGUAGES.map((lang, idx) => (
                                <Bar
                                    key={lang}
                                    dataKey={lang}
                                    stackId="a"
                                    fill={`var(--color-${lang})`}
                                    radius={idx === ALL_POI_LANGUAGES.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                                />
                            ))}
                        </BarChart>
                    </ChartContainer>
                ) : (
                    <ChartContainer config={listenSingleChartConfig} className="aspect-auto h-72 w-full">
                        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
                            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Bar dataKey="count" fill="var(--color-count)" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ChartContainer>
                )}
            </CardContent>
            <CardFooter className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                <div className="flex flex-wrap items-center gap-4">
                    <span>
                        Period listens:{" "}
                        <strong className="text-foreground tabular-nums">{totalCount.toLocaleString()}</strong>
                    </span>
                    <span>
                        All-time listens:{" "}
                        <strong className="text-foreground tabular-nums">{allTimeCount.toLocaleString()}</strong>
                    </span>
                    {language !== "all" && (
                        <Badge variant="outline" className="text-[11px]">
                            Filtered: {LANGUAGE_LABELS[language]}
                        </Badge>
                    )}
                </div>
                {peakBucket ? (
                    <span className="flex items-center gap-1 text-foreground">
                        <TrendingUp className="size-3.5 text-emerald-500" />
                        Peak at <strong>{peakBucket.label}</strong> ({peakBucket.count.toLocaleString()} listens)
                    </span>
                ) : (
                    <span>No peak playback in {periodLabel}</span>
                )}
            </CardFooter>
        </Card>
    );
};

type PoiVisitVsListenChartCardProps = {
    periodLabel: string;
    visitData: AnalyticsBucket[];
    listenData: AnalyticsBucket[];
    totalVisits: number;
    totalListens: number;
    isLoading: boolean;
};

export const PoiVisitVsListenChartCard = ({
    periodLabel,
    visitData,
    listenData,
    totalVisits,
    totalListens,
    isLoading,
}: PoiVisitVsListenChartCardProps) => {
    const mergedData = useMemo(() => {
        if (!visitData.length && !listenData.length) {
            return [];
        }

        const listenByTime = new Map<number, number>();
        for (const item of listenData) {
            listenByTime.set(item.time, item.count);
        }

        const baseBuckets = visitData.length >= listenData.length ? visitData : listenData;
        const visitByTime = new Map<number, number>();
        for (const item of visitData) {
            visitByTime.set(item.time, item.count);
        }

        return baseBuckets.map(bucket => ({
            time: bucket.time,
            label: bucket.label,
            visits: visitByTime.get(bucket.time) ?? 0,
            listens: listenByTime.get(bucket.time) ?? 0,
        }));
    }, [listenData, visitData]);

    const listenPerVisitRatio = useMemo(() => {
        if (totalVisits <= 0) {
            return null;
        }

        return Math.round((totalListens / totalVisits) * 100);
    }, [totalListens, totalVisits]);

    return (
        <Card>
            <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="size-4 text-primary" />
                    Visits vs. Audio Listens Comparison
                </CardTitle>
                <CardDescription>
                    Compare foot/page traffic with audio guide engagement across {periodLabel}.
                </CardDescription>
                {listenPerVisitRatio !== null && (
                    <CardAction>
                        <Badge variant="secondary">{listenPerVisitRatio}% listen-to-visit rate</Badge>
                    </CardAction>
                )}
            </CardHeader>
            <CardContent className="pt-4">
                {isLoading ? (
                    <Skeleton className="h-64 w-full rounded-lg" />
                ) : mergedData.length === 0 ? (
                    <Empty className="h-64 border">
                        <EmptyHeader>
                            <EmptyMedia variant="icon">
                                <TrendingUp />
                            </EmptyMedia>
                            <EmptyTitle>No comparison data</EmptyTitle>
                            <EmptyDescription>Select a POI and period to compare visits with listens.</EmptyDescription>
                        </EmptyHeader>
                    </Empty>
                ) : (
                    <ChartContainer config={comparisonChartConfig} className="aspect-auto h-64 w-full">
                        <AreaChart data={mergedData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
                            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
                            <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
                            <ChartLegend content={<ChartLegendContent />} />
                            <Area
                                type="monotone"
                                dataKey="visits"
                                stroke="var(--color-visits)"
                                fill="var(--color-visits)"
                                fillOpacity={0.18}
                                strokeWidth={2}
                            />
                            <Area
                                type="monotone"
                                dataKey="listens"
                                stroke="var(--color-listens)"
                                fill="var(--color-listens)"
                                fillOpacity={0.18}
                                strokeWidth={2}
                            />
                        </AreaChart>
                    </ChartContainer>
                )}
            </CardContent>
        </Card>
    );
};

type PoiLanguageBreakdownCardProps = {
    localizations: PoiLanguageAnalytics[];
    selectedLanguage: PoiLanguage | "all";
    onSelectLanguage: (language: PoiLanguage | "all") => void;
    isLoading: boolean;
};

export const PoiLanguageBreakdownCard = ({
    localizations,
    selectedLanguage,
    onSelectLanguage,
    isLoading,
}: PoiLanguageBreakdownCardProps) => {
    const { rows, periodSum, allTimeSum } = useMemo(() => {
        const byLang = new Map<PoiLanguage, PoiLanguageAnalytics>();
        for (const loc of localizations) {
            byLang.set(loc.language, loc);
        }

        const fullList = ALL_POI_LANGUAGES.map(lang => {
            const found = byLang.get(lang);
            return {
                language: lang,
                totalCount: found?.totalCount ?? 0,
                allTimeCount: found?.allTimeCount ?? 0,
                data: found?.data ?? [],
            };
        }).sort((a, b) => b.totalCount - a.totalCount || b.allTimeCount - a.allTimeCount);

        const totalPeriod = fullList.reduce((sum, item) => sum + item.totalCount, 0);
        const totalAllTime = fullList.reduce((sum, item) => sum + item.allTimeCount, 0);

        return {
            rows: fullList,
            periodSum: totalPeriod,
            allTimeSum: totalAllTime,
        };
    }, [localizations]);

    return (
        <Card>
            <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2">
                    <Globe className="size-4 text-primary" />
                    Localization Language Breakdown
                </CardTitle>
                <CardDescription>
                    Audio listens by language in the selected period vs. all-time. Click a language to filter.
                </CardDescription>
                {selectedLanguage !== "all" && (
                    <CardAction>
                        <Button variant="ghost" size="xs" onClick={() => onSelectLanguage("all")}>
                            Reset filter
                        </Button>
                    </CardAction>
                )}
            </CardHeader>
            <CardContent className="flex flex-col gap-3 pt-4">
                {isLoading ? (
                    <div className="flex flex-col gap-2.5">
                        {Array.from({ length: 5 }).map((_, idx) => (
                            <Skeleton key={idx} className="h-14 w-full rounded-lg" />
                        ))}
                    </div>
                ) : (
                    rows.map(item => {
                        const periodShare = periodSum > 0 ? Math.round((item.totalCount / periodSum) * 100) : 0;
                        const allTimeShare = allTimeSum > 0 ? Math.round((item.allTimeCount / allTimeSum) * 100) : 0;
                        const isSelected = selectedLanguage === item.language;

                        return (
                            <button
                                key={item.language}
                                type="button"
                                onClick={() => onSelectLanguage(isSelected ? "all" : item.language)}
                                className={cn(
                                    "flex flex-col gap-2 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50",
                                    isSelected && "border-primary bg-primary/5 ring-1 ring-primary/30",
                                )}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <Badge variant={isSelected ? "default" : "secondary"}>
                                            {LANGUAGE_SHORT_LABELS[item.language]}
                                        </Badge>
                                        <span className="text-sm font-medium">{LANGUAGE_LABELS[item.language]}</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-xs">
                                        <span className="font-medium text-foreground tabular-nums">
                                            {item.totalCount.toLocaleString()} in period ({periodShare}%)
                                        </span>
                                        <span className="text-muted-foreground tabular-nums">
                                            · {item.allTimeCount.toLocaleString()} all-time ({allTimeShare}%)
                                        </span>
                                    </div>
                                </div>
                                <Progress value={periodShare} className="h-1.5" />
                            </button>
                        );
                    })
                )}
            </CardContent>
        </Card>
    );
};
