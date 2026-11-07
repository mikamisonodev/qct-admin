"use client";

import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";

import request from "@/api/request";
import { toast } from "@/components/ui/toast";
import type { OwnerSummary } from "@/hooks/use-owner-registrations";
import { getErrorMessage } from "@/lib/utils";

export type SubmissionStatus = "pending" | "approved" | "rejected";

export type PoiSummary = {
    id: string;
    name: string;
    listenCount: number;
    visitCount: number;
};

export type PoiSubmission = {
    id: string;
    status: SubmissionStatus;
    adminNote?: string | null;
    poi: PoiSummary;
    owner?: OwnerSummary;
};

export type SubmissionsParams = {
    limit?: number;
    offset?: number;
    status?: SubmissionStatus | "all";
    enabled?: boolean;
};

export type ReviewSubmissionInput = {
    id: string;
    adminNote?: string;
};

export const submissionsKey = ["submissions"] as const;

export const submissionsQueryKey = (params: SubmissionsParams) => [...submissionsKey, params] as const;

export const submissionDetailQueryKey = (id: string) => [...submissionsKey, "detail", id] as const;

const SUBMISSION_STORAGE_PREFIX = "qct_owner_submissions_";

export const getSavedSubmissionIds = (userId?: string): string[] => {
    if (typeof window === "undefined" || !userId) {
        return [];
    }

    try {
        const raw = window.localStorage.getItem(`${SUBMISSION_STORAGE_PREFIX}${userId}`);

        if (!raw) {
            return [];
        }

        const parsed = JSON.parse(raw);

        return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
    } catch {
        return [];
    }
};

export const saveSubmissionId = (userId: string | undefined, submissionId: string) => {
    if (typeof window === "undefined" || !userId || !submissionId) {
        return;
    }

    try {
        const existing = getSavedSubmissionIds(userId);
        const next = [submissionId, ...existing.filter(id => id !== submissionId)];
        window.localStorage.setItem(`${SUBMISSION_STORAGE_PREFIX}${userId}`, JSON.stringify(next));
    } catch {
        // Ignore storage write errors
    }
};

export const useSubmissions = (params: SubmissionsParams = {}) => {
    const { limit = 10, offset = 0, status = "all", enabled = true } = params;

    return useQuery({
        queryKey: submissionsQueryKey({ limit, offset, status }),
        queryFn: async (): Promise<PoiSubmission[]> => {
            const response = await request.get<PoiSubmission[]>("/submissions", {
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

export const useSubmissionById = (id: string | null) => {
    return useQuery({
        queryKey: submissionDetailQueryKey(id ?? ""),
        queryFn: async (): Promise<PoiSubmission> => {
            const response = await request.get<PoiSubmission>(`/submissions/${id}`);

            return response.data;
        },
        enabled: Boolean(id),
    });
};

export const useSubmissionsByIds = (ids: string[]) => {
    const uniqueIds = Array.from(new Set(ids.filter(Boolean)));

    const queries = useQueries({
        queries: uniqueIds.map(id => ({
            queryKey: submissionDetailQueryKey(id),
            queryFn: async (): Promise<PoiSubmission> => {
                const response = await request.get<PoiSubmission>(`/submissions/${id}`);

                return response.data;
            },
            retry: false,
        })),
    });

    const data = queries.map(query => query.data).filter((item): item is PoiSubmission => Boolean(item));
    const isLoading = queries.some(query => query.isLoading);
    const isFetching = queries.some(query => query.isFetching);

    return {
        data,
        isLoading,
        isFetching,
        refetchAll: () => Promise.all(queries.map(query => query.refetch())),
    };
};

export const useApproveSubmission = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ id, adminNote }: ReviewSubmissionInput): Promise<void> => {
            await request.post(`/submissions/${id}/approve`, {
                adminNote: adminNote?.trim() || undefined,
            });
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Approval failed",
                description: getErrorMessage(error, "Failed to approve POI submission."),
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: submissionsKey });
            queryClient.invalidateQueries({ queryKey: ["pois"] });
            toast.add({
                type: "success",
                title: "Submission approved",
                description: "The POI activation submission has been approved.",
            });
        },
    });
};

export const useRejectSubmission = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ id, adminNote }: ReviewSubmissionInput): Promise<void> => {
            await request.post(`/submissions/${id}/reject`, {
                adminNote: adminNote?.trim() || undefined,
            });
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Rejection failed",
                description: getErrorMessage(error, "Failed to reject POI submission."),
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: submissionsKey });
            queryClient.invalidateQueries({ queryKey: ["pois"] });
            toast.add({
                type: "success",
                title: "Submission rejected",
                description: "The POI activation submission has been rejected.",
            });
        },
    });
};
