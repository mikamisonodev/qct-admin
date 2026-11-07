"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import request from "@/api/request";
import { toast } from "@/components/ui/toast";
import { saveSubmissionId, submissionsKey } from "@/hooks/use-submissions";
import { getErrorMessage } from "@/lib/utils";

export type OwnerNotification = {
    id: string;
    message: string;
    adminNote?: string | null;
    submissionId: string;
    isRead: boolean;
    createdAt: string;
};

export type NotificationsParams = {
    limit?: number;
    offset?: number;
    enabled?: boolean;
};

export const notificationsKey = ["owner", "notifications"] as const;

export const notificationsQueryKey = (params: NotificationsParams) => [...notificationsKey, params] as const;

export const useOwnerNotifications = (params: NotificationsParams = {}, userId?: string) => {
    const { limit = 10, offset = 0, enabled = true } = params;

    return useQuery({
        queryKey: notificationsQueryKey({ limit, offset }),
        queryFn: async (): Promise<OwnerNotification[]> => {
            const response = await request.get<OwnerNotification[]>("/owner/notification", {
                params: { limit, offset },
            });

            if (userId && Array.isArray(response.data)) {
                for (const item of response.data) {
                    if (item.submissionId) {
                        saveSubmissionId(userId, item.submissionId);
                    }
                }
            }

            return response.data;
        },
        enabled,
        placeholderData: keepPreviousData,
    });
};

export const useMarkNotificationAsRead = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (id: string): Promise<OwnerNotification> => {
            const response = await request.patch<OwnerNotification>(`/owner/notification/${id}/read`);

            return response.data;
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Action failed",
                description: getErrorMessage(error, "Could not mark the notification as read."),
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: notificationsKey });
        },
    });
};

export const useMarkAllNotificationsAsRead = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (): Promise<{ count: number }> => {
            const response = await request.patch<{ count: number }>("/owner/notification/all-read");

            return response.data;
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Action failed",
                description: getErrorMessage(error, "Could not mark all notifications as read."),
            });
        },
        onSuccess: data => {
            queryClient.invalidateQueries({ queryKey: notificationsKey });
            toast.add({
                type: "success",
                title: "Notifications marked as read",
                description: `${data.count ?? 0} notification(s) marked as read.`,
            });
        },
    });
};

export const useOwnerNotificationEvents = (enabled = true, userId?: string) => {
    const queryClient = useQueryClient();
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        if (!enabled || typeof window === "undefined") {
            return;
        }

        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
        const source = new EventSource(`${baseUrl}/owner/notification/event`, {
            withCredentials: true,
        });

        source.onopen = () => {
            setConnected(true);
        };

        source.onmessage = message => {
            try {
                const payload = JSON.parse(message.data) as OwnerNotification;

                if (payload.submissionId) {
                    saveSubmissionId(userId, payload.submissionId);
                }

                queryClient.invalidateQueries({ queryKey: notificationsKey });
                queryClient.invalidateQueries({ queryKey: submissionsKey });

                if (payload.message) {
                    toast.add({
                        type: "info",
                        title: "New notification",
                        description: payload.message,
                    });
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
    }, [enabled, queryClient, userId]);

    return { connected };
};
