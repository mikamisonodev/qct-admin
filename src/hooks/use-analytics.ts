"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import request from "@/api/request";
import type { PoiLanguage } from "@/hooks/use-pois";

export type AnalyticsPeriod = "day" | "month" | "year";

export type AnalyticsBucket = {
    time: number;
    label: string;
    count: number;
};

export type AnalyticsResponse = {
    id: string;
    period: AnalyticsPeriod;
    year: number;
    month?: number;
    day?: number;
    totalCount: number;
    allTimeCount: number;
    data: AnalyticsBucket[];
};

export type PoiLanguageAnalytics = {
    language: PoiLanguage;
    totalCount: number;
    allTimeCount: number;
    data: AnalyticsBucket[];
};

export type PoiListenAnalyticsResponse = AnalyticsResponse & {
    language?: PoiLanguage;
    localizations: PoiLanguageAnalytics[];
};

export type AnalyticsQueryParams = {
    period?: AnalyticsPeriod;
    date?: string;
    day?: number;
    month?: number;
    year?: number;
    enabled?: boolean;
};

export type PoiListenAnalyticsQueryParams = AnalyticsQueryParams & {
    language?: PoiLanguage;
};

export const analyticsKey = ["analytics"] as const;

export const poiVisitAnalyticsQueryKey = (id: string, params: Omit<AnalyticsQueryParams, "enabled">) =>
    [...analyticsKey, "poi", id, "visit", params] as const;

export const poiListenAnalyticsQueryKey = (id: string, params: Omit<PoiListenAnalyticsQueryParams, "enabled">) =>
    [...analyticsKey, "poi", id, "listen", params] as const;

export const menuVisitAnalyticsQueryKey = (id: string, params: Omit<AnalyticsQueryParams, "enabled">) =>
    [...analyticsKey, "menu", id, "visit", params] as const;

const buildQueryParams = (params: Omit<PoiListenAnalyticsQueryParams, "enabled">) => {
    const query: Record<string, string | number> = {};

    if (params.period) {
        query.period = params.period;
    }

    if (params.date) {
        query.date = params.date;
    }

    if (params.day !== undefined) {
        query.day = params.day;
    }

    if (params.month !== undefined) {
        query.month = params.month;
    }

    if (params.year !== undefined) {
        query.year = params.year;
    }

    if (params.language) {
        query.language = params.language;
    }

    return query;
};

export const usePoiVisitAnalytics = (id: string | null, params: AnalyticsQueryParams = {}) => {
    const { period = "day", date, day, month, year, enabled = true } = params;
    const queryParams = { period, date, day, month, year };

    return useQuery({
        queryKey: poiVisitAnalyticsQueryKey(id ?? "", queryParams),
        queryFn: async (): Promise<AnalyticsResponse> => {
            const response = await request.get<AnalyticsResponse>(`/analytics/poi/${id}/visit`, {
                params: buildQueryParams(queryParams),
            });

            return response.data;
        },
        enabled: Boolean(id) && enabled,
        placeholderData: keepPreviousData,
    });
};

export const usePoiListenAnalytics = (id: string | null, params: PoiListenAnalyticsQueryParams = {}) => {
    const { period = "day", date, day, month, year, language, enabled = true } = params;
    const queryParams = { period, date, day, month, year, language };

    return useQuery({
        queryKey: poiListenAnalyticsQueryKey(id ?? "", queryParams),
        queryFn: async (): Promise<PoiListenAnalyticsResponse> => {
            const response = await request.get<PoiListenAnalyticsResponse>(`/analytics/poi/${id}/listen`, {
                params: buildQueryParams(queryParams),
            });

            return response.data;
        },
        enabled: Boolean(id) && enabled,
        placeholderData: keepPreviousData,
    });
};

export const useMenuVisitAnalytics = (id: string | null, params: AnalyticsQueryParams = {}) => {
    const { period = "day", date, day, month, year, enabled = true } = params;
    const queryParams = { period, date, day, month, year };

    return useQuery({
        queryKey: menuVisitAnalyticsQueryKey(id ?? "", queryParams),
        queryFn: async (): Promise<AnalyticsResponse> => {
            const response = await request.get<AnalyticsResponse>(`/analytics/menu/${id}/visit`, {
                params: buildQueryParams(queryParams),
            });

            return response.data;
        },
        enabled: Boolean(id) && enabled,
        placeholderData: keepPreviousData,
    });
};
