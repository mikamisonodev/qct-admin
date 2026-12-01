"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useEffect, useState } from "react";

import request from "@/api/request";
import { toast } from "@/components/ui/toast";
import type { TranslationStatus } from "@/hooks/use-menus";
import { saveSubmissionId, submissionsKey } from "@/hooks/use-submissions";
import { getErrorMessage } from "@/lib/utils";

export type MenuSummary = {
    id: string;
    name: string;
    address: string;
    visitCount: number;
};

export type PoiLocation = {
    x: number;
    y: number;
};

export type PoiLanguage = "vi" | "en" | "ja" | "ko" | "zh-CN";

export type PoiLocalization = {
    language: PoiLanguage;
    description: string;
    audioPath?: string | null;
    listenCount: number;
    visitCount: number;
};

export type PoiItem = {
    id: string;
    name: string;
    description?: string;
    images: string[];
    menu: MenuSummary;
    visitCount: number;
    location: PoiLocation;
    geofenceRadius: number;
    audioPriority: number;
    audioStatus?: TranslationStatus;
    activationRequest?: boolean;
    isActive?: boolean;
    createdAt?: string;
    updatedAt?: string;
};

export type PoiDetail = PoiItem & {
    localizations: PoiLocalization[];
};

export type PoisParams = {
    limit?: number;
    offset?: number;
    enabled?: boolean;
};

export type CreatePoiInput = {
    name: string;
    description: string;
    menuId: string;
    latitude: number;
    longitude: number;
    geofenceRadius?: number;
    audioPriority?: number;
    images?: File[];
};

export type UpdatePoiInput = {
    id: string;
    name?: string;
    description?: string;
    menuId?: string;
    latitude?: number;
    longitude?: number;
    geofenceRadius?: number;
    audioPriority?: number;
    removeImages?: string[];
    images?: File[];
};

export type PoiTranslationEvent = {
    type: "active" | "progress" | "completed" | "failed";
    progress?: number;
    doneTranslationLanguage?: string;
    poiId: string;
};

export const poisKey = ["pois"] as const;

export const ownerPoisQueryKey = (params: PoisParams) => [...poisKey, "owner", params] as const;

export const poiDetailQueryKey = (id: string) => [...poisKey, "detail", id] as const;

export const ownerPoiDetailQueryKey = (id: string) => [...poisKey, "owner-detail", id] as const;

export const useOwnerPois = (params: PoisParams = {}) => {
    const { limit = 10, offset = 0, enabled = true } = params;

    return useQuery({
        queryKey: ownerPoisQueryKey({ limit, offset }),
        queryFn: async (): Promise<PoiItem[]> => {
            const response = await request.get<PoiItem[]>("/owner/poi", {
                params: { limit, offset },
            });

            return response.data;
        },
        enabled,
        placeholderData: keepPreviousData,
    });
};

/**
 * Fetch POI details via `GET /poi/{id}`.
 * By default only active POIs are returned. Admins may pass `ownerId`
 * to retrieve an inactive POI belonging to that owner.
 */
export const usePoiById = (id: string | null, ownerId?: string | null) => {
    return useQuery({
        queryKey: [...poiDetailQueryKey(id ?? ""), ownerId ?? null] as const,
        queryFn: async (): Promise<PoiDetail> => {
            const response = await request.get<PoiDetail>(`/poi/${id}`, {
                params: ownerId ? { ownerId } : undefined,
            });

            return response.data;
        },
        enabled: Boolean(id),
        retry: false,
    });
};

export const useOwnerPoiById = (id: string | null) => {
    return useQuery({
        queryKey: ownerPoiDetailQueryKey(id ?? ""),
        queryFn: async (): Promise<PoiDetail> => {
            const response = await request.get<PoiDetail>(`/owner/poi/${id}`);

            return response.data;
        },
        enabled: Boolean(id),
        retry: false,
    });
};

export const useCreatePoi = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (input: CreatePoiInput): Promise<PoiItem> => {
            const formData = new FormData();
            formData.append("name", input.name);
            formData.append("description", input.description);
            formData.append("menuId", input.menuId);
            formData.append("latitude", String(input.latitude));
            formData.append("longitude", String(input.longitude));

            if (input.geofenceRadius !== undefined) {
                formData.append("geofenceRadius", String(input.geofenceRadius));
            }

            if (input.audioPriority !== undefined) {
                formData.append("audioPriority", String(input.audioPriority));
            }

            if (input.images && input.images.length > 0) {
                for (const file of input.images) {
                    formData.append("image", file);
                }
            }

            const response = await request.post<PoiItem>("/poi", formData);

            return response.data;
        },
        onError: (error: unknown) => {
            if (isAxiosError(error) && error.response?.status === 409) {
                toast.add({
                    type: "error",
                    title: "POI creation blocked",
                    description:
                        "Another POI already exists within 20 meters of this location. Please choose a location farther away.",
                });
                return;
            }

            toast.add({
                type: "error",
                title: "Failed to create POI",
                description: getErrorMessage(error, "Could not create the point of interest."),
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: poisKey });
            toast.add({
                type: "success",
                title: "POI created",
                description: "The point of interest has been created and queued for audio translation.",
            });
        },
    });
};

export const useUpdatePoi = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (input: UpdatePoiInput): Promise<PoiItem> => {
            const formData = new FormData();

            if (input.name !== undefined) {
                formData.append("name", input.name);
            }

            if (input.description !== undefined) {
                formData.append("description", input.description);
            }

            if (input.menuId !== undefined) {
                formData.append("menuId", input.menuId);
            }

            if (input.latitude !== undefined) {
                formData.append("latitude", String(input.latitude));
            }

            if (input.longitude !== undefined) {
                formData.append("longitude", String(input.longitude));
            }

            if (input.geofenceRadius !== undefined) {
                formData.append("geofenceRadius", String(input.geofenceRadius));
            }

            if (input.audioPriority !== undefined) {
                formData.append("audioPriority", String(input.audioPriority));
            }

            if (input.removeImages && input.removeImages.length > 0) {
                for (const hash of input.removeImages) {
                    formData.append("removeImages", hash);
                }
            }

            if (input.images && input.images.length > 0) {
                for (const file of input.images) {
                    formData.append("image", file);
                }
            }

            const response = await request.patch<PoiItem>(`/poi/${input.id}`, formData);

            return response.data;
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Failed to update POI",
                description: getErrorMessage(error, "Could not update the point of interest."),
            });
        },
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: poisKey });
            queryClient.invalidateQueries({ queryKey: poiDetailQueryKey(variables.id) });
            queryClient.invalidateQueries({ queryKey: ownerPoiDetailQueryKey(variables.id) });
            toast.add({
                type: "success",
                title: "POI updated",
                description: "The point of interest has been updated.",
            });
        },
    });
};

export const useDeletePoi = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (id: string): Promise<PoiItem> => {
            const response = await request.delete<PoiItem>(`/poi/${id}`);

            return response.data;
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Failed to delete POI",
                description: getErrorMessage(error, "Could not delete the point of interest."),
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: poisKey });
            toast.add({
                type: "success",
                title: "POI deleted",
                description: "The point of interest has been removed.",
            });
        },
    });
};

export const useRequestPoiActivation = (userId?: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (poiId: string): Promise<{ id: string }> => {
            const response = await request.post<{ id: string }>(`/poi/${poiId}/activation-request`);

            return response.data;
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Activation request failed",
                description: getErrorMessage(error, "Could not submit the POI activation request."),
            });
        },
        onSuccess: data => {
            if (data?.id) {
                saveSubmissionId(userId, data.id);
            }

            queryClient.invalidateQueries({ queryKey: poisKey });
            queryClient.invalidateQueries({ queryKey: submissionsKey });
            toast.add({
                type: "success",
                title: "Activation requested",
                description: "Your POI activation request has been sent to the admin team.",
            });
        },
    });
};

export const usePoiTranslationEvents = (enabled = true) => {
    const queryClient = useQueryClient();
    const [eventsByPoiId, setEventsByPoiId] = useState<Record<string, PoiTranslationEvent>>({});
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        if (!enabled || typeof window === "undefined") {
            return;
        }

        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
        const source = new EventSource(`${baseUrl}/poi/translation/event`, {
            withCredentials: true,
        });

        source.onopen = () => {
            setConnected(true);
        };

        source.onmessage = message => {
            try {
                const payload = JSON.parse(message.data) as PoiTranslationEvent;

                if (!payload.poiId) {
                    return;
                }

                setEventsByPoiId(prev => ({
                    ...prev,
                    [payload.poiId]: payload,
                }));

                if (payload.type === "completed" || payload.type === "failed") {
                    queryClient.invalidateQueries({ queryKey: poisKey });
                }
            } catch {
                // Ignore malformed SSE payloads
            }
        };

        source.onerror = () => {
            setConnected(false);
        };

        return () => {
            source.close();
            setConnected(false);
        };
    }, [enabled, queryClient]);

    return { eventsByPoiId, connected };
};
