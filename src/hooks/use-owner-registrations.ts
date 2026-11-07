"use client";

import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";

import request from "@/api/request";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/utils";

export type RegistrationStatus = "pending" | "approved" | "rejected";

export type OwnerSummary = {
    id: string;
    name: string;
    image?: string | null;
};

export type OwnerRegistration = {
    id: string;
    status: RegistrationStatus;
    businessName: string;
    businessAddress: string;
    businessPhone: string;
    adminNote?: string | null;
    createdAt: string;
    owner?: OwnerSummary;
};

export type OwnerRegistrationsParams = {
    limit?: number;
    offset?: number;
    status?: RegistrationStatus | "all";
    enabled?: boolean;
};

export type CreateRegistrationInput = {
    businessName: string;
    businessAddress: string;
    businessPhone: string;
};

export type ReviewRegistrationInput = {
    id: string;
    adminNote?: string;
};

export const ownerRegistrationsKey = ["owner", "registrations"] as const;

export const ownerRegistrationsQueryKey = (params: OwnerRegistrationsParams) =>
    [...ownerRegistrationsKey, params] as const;

export const ownerRegistrationDetailQueryKey = (id: string) => [...ownerRegistrationsKey, "detail", id] as const;

const STORAGE_KEY_PREFIX = "qct_owner_registrations_";

export const getSavedRegistrationIds = (userId?: string): string[] => {
    if (typeof window === "undefined" || !userId) {
        return [];
    }

    try {
        const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${userId}`);

        if (!raw) {
            return [];
        }

        const parsed = JSON.parse(raw);

        return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
    } catch {
        return [];
    }
};

export const saveRegistrationId = (userId: string | undefined, registrationId: string) => {
    if (typeof window === "undefined" || !userId) {
        return;
    }

    try {
        const existing = getSavedRegistrationIds(userId);
        const next = [registrationId, ...existing.filter(id => id !== registrationId)];
        window.localStorage.setItem(`${STORAGE_KEY_PREFIX}${userId}`, JSON.stringify(next));
    } catch {
        // Ignore storage write errors
    }
};

export const useOwnerRegistrations = (params: OwnerRegistrationsParams = {}) => {
    const { limit = 10, offset = 0, status = "all", enabled = true } = params;

    return useQuery({
        queryKey: ownerRegistrationsQueryKey({ limit, offset, status }),
        queryFn: async (): Promise<OwnerRegistration[]> => {
            const response = await request.get<OwnerRegistration[]>("/owner/registration", {
                params: {
                    limit,
                    offset,
                    ...(status !== "all" ? { status } : {}),
                },
            });

            return response.data;
        },
        enabled,
        placeholderData: keepPreviousData,
        retry: false,
    });
};

export const useOwnerRegistrationById = (id: string | null) => {
    return useQuery({
        queryKey: ownerRegistrationDetailQueryKey(id ?? ""),
        queryFn: async (): Promise<OwnerRegistration> => {
            const response = await request.get<OwnerRegistration>(`/owner/registration/${id}`);

            return response.data;
        },
        enabled: Boolean(id),
    });
};

export const useSavedOwnerRegistrations = (ids: string[]) => {
    const queries = useQueries({
        queries: ids.map(id => ({
            queryKey: ownerRegistrationDetailQueryKey(id),
            queryFn: async (): Promise<OwnerRegistration> => {
                const response = await request.get<OwnerRegistration>(`/owner/registration/${id}`);

                return response.data;
            },
            retry: false,
        })),
    });

    const data = queries.map(query => query.data).filter((item): item is OwnerRegistration => Boolean(item));
    const isLoading = queries.some(query => query.isLoading);
    const isFetching = queries.some(query => query.isFetching);

    return {
        data,
        isLoading,
        isFetching,
        refetchAll: () => Promise.all(queries.map(query => query.refetch())),
    };
};

export const useCreateOwnerRegistration = (userId?: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (input: CreateRegistrationInput): Promise<OwnerRegistration> => {
            const response = await request.post<OwnerRegistration>("/owner/registration", input);

            return response.data;
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Registration failed",
                description: getErrorMessage(error, "Failed to submit owner registration."),
            });
        },
        onSuccess: data => {
            saveRegistrationId(userId, data.id);
            queryClient.setQueryData(ownerRegistrationDetailQueryKey(data.id), data);
            queryClient.invalidateQueries({ queryKey: ownerRegistrationsKey });
            toast.add({
                type: "success",
                title: "Registration submitted",
                description: "Your owner registration request has been sent for admin review.",
            });
        },
    });
};

export const useApproveOwnerRegistration = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ id, adminNote }: ReviewRegistrationInput): Promise<OwnerRegistration> => {
            const response = await request.post<OwnerRegistration>(`/owner/registration/${id}/approve`, {
                adminNote: adminNote?.trim() || undefined,
            });

            return response.data;
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Approval failed",
                description: getErrorMessage(error, "Failed to approve registration."),
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ownerRegistrationsKey });
            toast.add({
                type: "success",
                title: "Registration approved",
                description: "The applicant has been approved as a POI owner.",
            });
        },
    });
};

export const useRejectOwnerRegistration = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ id, adminNote }: ReviewRegistrationInput): Promise<OwnerRegistration> => {
            const response = await request.post<OwnerRegistration>(`/owner/registration/${id}/reject`, {
                adminNote: adminNote?.trim() || undefined,
            });

            return response.data;
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Rejection failed",
                description: getErrorMessage(error, "Failed to reject registration."),
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ownerRegistrationsKey });
            toast.add({
                type: "success",
                title: "Registration rejected",
                description: "The owner registration request has been rejected.",
            });
        },
    });
};
