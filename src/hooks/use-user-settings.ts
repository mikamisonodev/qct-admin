"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import request from "@/api/request";
import { toast } from "@/components/ui/toast";
import type { DeviceSession } from "@/hooks/use-device-sessions";
import authClient from "@/lib/auth-client";
import { getErrorMessage } from "@/lib/utils";

export type UserSessionItem = {
    id: string;
    token: string;
    userId: string;
    ipAddress?: string | null;
    userAgent?: string | null;
    createdAt: Date | string;
    updatedAt: Date | string;
    expiresAt: Date | string;
};

export type ChangePasswordInput = {
    currentPassword: string;
    newPassword: string;
    revokeOtherSessions?: boolean;
};

export const userSessionsQueryKey = ["auth", "sessions"] as const;
const deviceSessionsQueryKey = ["auth", "device-sessions"] as const;

const refreshAuthSession = async () => {
    const sessionAtom = authClient.$store.atoms.session;
    await sessionAtom?.get()?.refetch?.({ query: { disableCookieCache: true } });
};

const updateSessionUserImage = (image: string | null) => {
    const sessionAtom = authClient.$store.atoms.session;
    const current = sessionAtom?.get();

    if (!sessionAtom || !current?.data?.user) {
        return;
    }

    sessionAtom.set({
        ...current,
        data: {
            ...current.data,
            user: {
                ...current.data.user,
                image,
            },
        },
    });
};

/**
 * Update the current user's display name / username via Better Auth.
 */
export const useUpdateProfile = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (input: { name: string }) => {
            const { data, error } = await authClient.updateUser({
                name: input.name,
            });

            if (error) {
                throw new Error(error.message ?? "Failed to update your profile.");
            }

            await refreshAuthSession();

            return data;
        },
        onError: (error: Error) => {
            toast.add({
                type: "error",
                title: "Could not update profile",
                description: error.message,
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: deviceSessionsQueryKey });
            queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
            toast.add({
                type: "success",
                title: "Profile updated",
                description: "Your username has been saved.",
            });
        },
    });
};

/**
 * Upload and replace the current user's avatar via PATCH /user/@me/avatar,
 * then update the session user's image hash with the response `image`.
 */
export const useUpdateAvatar = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (file: File): Promise<{ image: string }> => {
            const formData = new FormData();
            formData.append("avatar", file);

            const response = await request.patch<{ image: string }>("/user/@me/avatar", formData);
            const newImage = response.data.image;

            updateSessionUserImage(newImage);
            await authClient.updateUser({ image: newImage }, { disableSignal: true }).catch(() => undefined);
            await refreshAuthSession().catch(() => undefined);
            updateSessionUserImage(newImage);

            return response.data;
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Could not update avatar",
                description: getErrorMessage(error, "Failed to upload the new avatar."),
            });
        },
        onSuccess: data => {
            updateSessionUserImage(data.image);
            const currentUserId = authClient.$store.atoms.session?.get()?.data?.user?.id;

            if (currentUserId) {
                queryClient.setQueryData<DeviceSession[]>(deviceSessionsQueryKey, old =>
                    old?.map(item =>
                        item.user.id === currentUserId ? { ...item, user: { ...item.user, image: data.image } } : item,
                    ),
                );
            }

            queryClient.invalidateQueries({ queryKey: deviceSessionsQueryKey });
            queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
            toast.add({
                type: "success",
                title: "Avatar updated",
                description: "Your profile picture has been updated.",
            });
        },
    });
};

/**
 * Delete the current user's avatar via DELETE /user/@me/avatar.
 */
export const useDeleteAvatar = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (): Promise<void> => {
            await request.delete("/user/@me/avatar");

            updateSessionUserImage(null);
            await authClient.updateUser({ image: null }, { disableSignal: true }).catch(() => undefined);
            await refreshAuthSession().catch(() => undefined);
            updateSessionUserImage(null);
        },
        onError: (error: unknown) => {
            toast.add({
                type: "error",
                title: "Could not remove avatar",
                description: getErrorMessage(error, "Failed to delete your avatar."),
            });
        },
        onSuccess: () => {
            updateSessionUserImage(null);
            const currentUserId = authClient.$store.atoms.session?.get()?.data?.user?.id;

            if (currentUserId) {
                queryClient.setQueryData<DeviceSession[]>(deviceSessionsQueryKey, old =>
                    old?.map(item =>
                        item.user.id === currentUserId ? { ...item, user: { ...item.user, image: null } } : item,
                    ),
                );
            }

            queryClient.invalidateQueries({ queryKey: deviceSessionsQueryKey });
            queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
            toast.add({
                type: "success",
                title: "Avatar removed",
                description: "Your profile picture has been removed.",
            });
        },
    });
};

/**
 * Change the current user's password via Better Auth.
 */
export const useChangePassword = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (input: ChangePasswordInput) => {
            const { data, error } = await authClient.changePassword({
                currentPassword: input.currentPassword,
                newPassword: input.newPassword,
                revokeOtherSessions: input.revokeOtherSessions,
            });

            if (error) {
                throw new Error(error.message ?? "Failed to change password.");
            }

            return data;
        },
        onError: (error: Error) => {
            toast.add({
                type: "error",
                title: "Could not change password",
                description: error.message,
            });
        },
        onSuccess: (_, variables) => {
            if (variables.revokeOtherSessions) {
                queryClient.invalidateQueries({ queryKey: userSessionsQueryKey });
                queryClient.invalidateQueries({ queryKey: deviceSessionsQueryKey });
            }

            toast.add({
                type: "success",
                title: "Password updated",
                description: "Your password has been changed.",
            });
        },
    });
};

/**
 * List all active sessions for the current user via Better Auth.
 */
export const useUserSessions = (enabled = true) => {
    return useQuery({
        queryKey: userSessionsQueryKey,
        enabled,
        staleTime: 0,
        queryFn: async (): Promise<UserSessionItem[]> => {
            const { data, error } = await authClient.listSessions();

            if (error) {
                throw new Error(error.message ?? "Failed to load active sessions.");
            }

            return (data ?? []) as UserSessionItem[];
        },
    });
};

/**
 * Revoke a specific session by token via Better Auth.
 */
export const useRevokeSession = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (token: string) => {
            const { data, error } = await authClient.revokeSession({ token });

            if (error) {
                throw new Error(error.message ?? "Failed to revoke the session.");
            }

            return data;
        },
        onError: (error: Error) => {
            toast.add({
                type: "error",
                title: "Could not revoke session",
                description: error.message,
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: userSessionsQueryKey });
            queryClient.invalidateQueries({ queryKey: deviceSessionsQueryKey });
            toast.add({
                type: "success",
                title: "Session revoked",
                description: "The selected session has been signed out.",
            });
        },
    });
};

/**
 * Revoke all other sessions for the current user except the active one.
 */
export const useRevokeOtherSessions = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async () => {
            const { data, error } = await authClient.revokeOtherSessions();

            if (error) {
                throw new Error(error.message ?? "Failed to revoke other sessions.");
            }

            return data;
        },
        onError: (error: Error) => {
            toast.add({
                type: "error",
                title: "Could not revoke sessions",
                description: error.message,
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: userSessionsQueryKey });
            queryClient.invalidateQueries({ queryKey: deviceSessionsQueryKey });
            toast.add({
                type: "success",
                title: "Other sessions revoked",
                description: "All other sessions have been signed out.",
            });
        },
    });
};
