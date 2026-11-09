"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import request from "@/api/request";
import { toast } from "@/components/ui/toast";
import type { PoiSummary } from "@/hooks/use-submissions";
import { getErrorMessage } from "@/lib/utils";

export type TranslationStatus = "processing" | "completed" | "waiting" | "failed";

export type MenuLocalization = {
    language?: string;
    name?: string;
    address?: string;
    description?: string;
    [key: string]: unknown;
};

export type MenuItem = {
    id: string;
    name: string;
    address: string;
    description?: string;
    image?: string | null;
    visitCount: number;
    translateStatus?: TranslationStatus;
    createdAt?: string;
    updatedAt?: string;
};

export type MenuDetail = MenuItem & {
    localizations: MenuLocalization[];
    pois: PoiSummary[];
};

export type MenusParams = {
    limit?: number;
    offset?: number;
    enabled?: boolean;
};

export type CreateMenuInput = {
    name: string;
    address: string;
    description: string;
    image?: File | null;
};

export type UpdateMenuInput = {
    id: string;
    name?: string;
    address?: string;
    description?: string;
    image?: File | null;
};

export type MenuTranslationEvent = {
    type: "active" | "progress" | "completed" | "failed";
    progress?: number;
    doneTranslationLanguage?: string;
    menuId: string;
};

export const menusKey = ["menus"] as const;

export const ownerMenusQueryKey = (params: MenusParams) => [...menusKey, "owner", params] as const;

export const menuDetailQueryKey = (id: string) => [...menusKey, "detail", id] as const;

export const useOwnerMenus = (params: MenusParams = {}) => {
    const { limit = 10, offset = 0, enabled = true } = params;

    return useQuery({
        queryKey: ownerMenusQueryKey({ limit, offset }),
        queryFn: async (): Promise<MenuItem[]> => {
            const response = await request.get<MenuItem[]>("/owner/menu", {
                params: { limit, offset },
            });

            return response.data;
        },
        enabled,
        placeholderData: keepPreviousData,
    });
};

export const useMenuById = (id: string | null) => {
    return useQuery({
        queryKey: menuDetailQueryKey(id ?? ""),
        queryFn: async (): Promise<MenuDetail> => {
            const response = await request.get<MenuDetail>(`/owner/menu/${id}`);
            if (!response.data || typeof response.data !== "object" || !("id" in response.data)) {
                throw new Error("Invalid menu detail response");
            }

            return response.data;
        },
        enabled: Boolean(id),
    });
};

export const useCreateMenu = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (input: CreateMenuInput): Promise<MenuItem> => {
            const formData = new FormData();
            formData.append("name", input.name);
            formData.append("address", input.address);
            formData.append("description", input.description);

            if (input.image) {
                formData.append("image", input.image);
            }

            const response = await request.post<MenuItem>("/menu", formData);

            return response.data;
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Failed to create menu",
                description: getErrorMessage(error, "Could not create the menu."),
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: menusKey });
            toast.add({
                type: "success",
                title: "Menu created",
                description: "The menu has been created and queued for translation.",
            });
        },
    });
};

export const useUpdateMenu = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (input: UpdateMenuInput): Promise<MenuItem> => {
            const formData = new FormData();

            if (input.name !== undefined) {
                formData.append("name", input.name);
            }

            if (input.address !== undefined) {
                formData.append("address", input.address);
            }

            if (input.description !== undefined) {
                formData.append("description", input.description);
            }

            if (input.image) {
                formData.append("image", input.image);
            }

            const response = await request.patch<MenuItem>(`/menu/${input.id}`, formData);

            return response.data;
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Failed to update menu",
                description: getErrorMessage(error, "Could not update the menu."),
            });
        },
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: menusKey });
            queryClient.invalidateQueries({ queryKey: menuDetailQueryKey(variables.id) });
            toast.add({
                type: "success",
                title: "Menu updated",
                description: "The menu details have been saved.",
            });
        },
    });
};

export const useDeleteMenu = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (id: string): Promise<MenuItem> => {
            const response = await request.delete<MenuItem>(`/menu/${id}`);

            return response.data;
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Failed to delete menu",
                description: getErrorMessage(error, "Could not delete the menu."),
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: menusKey });
            toast.add({
                type: "success",
                title: "Menu deleted",
                description: "The menu has been removed.",
            });
        },
    });
};

export const useMenuTranslationEvents = (enabled = true) => {
    const queryClient = useQueryClient();
    const [eventsByMenuId, setEventsByMenuId] = useState<Record<string, MenuTranslationEvent>>({});
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        if (!enabled || typeof window === "undefined") {
            return;
        }

        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
        const source = new EventSource(`${baseUrl}/menu/translation/event`, {
            withCredentials: true,
        });

        source.onopen = () => {
            setConnected(true);
        };

        source.onmessage = message => {
            try {
                const payload = JSON.parse(message.data) as MenuTranslationEvent;

                if (!payload.menuId) {
                    return;
                }

                setEventsByMenuId(prev => ({
                    ...prev,
                    [payload.menuId]: payload,
                }));

                if (payload.type === "completed" || payload.type === "failed") {
                    queryClient.invalidateQueries({ queryKey: menusKey });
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

    return { eventsByMenuId, connected };
};

export const menuRoomJoinedCountQueryKey = (id: string) => [...menusKey, "room", "joined", id] as const;

export const useMenuRoomJoinedCount = (menuId: string | null) => {
    const queryClient = useQueryClient();
    const query = useQuery({
        queryKey: menuRoomJoinedCountQueryKey(menuId ?? ""),
        queryFn: async (): Promise<number> => {
            const response = await request.get<{ joinedCount: number }>(`/menu/${menuId}/room/joined`);

            return response.data.joinedCount;
        },
        enabled: Boolean(menuId),
        refetchInterval: 10_000,
    });

    useEffect(() => {
        if (!menuId || typeof window === "undefined") {
            return;
        }

        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
        const source = new EventSource(`${baseUrl}/menu/${menuId}/room/count`, {
            withCredentials: true,
        });

        source.onmessage = message => {
            try {
                const payload = JSON.parse(message.data) as { joinedCount?: number };

                if (typeof payload.joinedCount === "number") {
                    queryClient.setQueryData(menuRoomJoinedCountQueryKey(menuId), payload.joinedCount);
                }
            } catch {
                // Ignore malformed SSE payloads
            }
        };

        return () => {
            source.close();
        };
    }, [menuId, queryClient]);

    return { joinedCount: menuId ? (query.data ?? null) : null };
};
