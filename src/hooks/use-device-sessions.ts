"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { toast } from "@/components/ui/toast";
import authClient from "@/lib/auth-client";

export type DeviceSession = {
    session: {
        id: string;
        token: string;
        userId: string;
        expiresAt: Date | string;
        createdAt: Date | string;
        updatedAt: Date | string;
    };
    user: {
        id: string;
        name: string;
        email: string;
        emailVerified: boolean;
        image?: string | null;
        role?: string | null;
        createdAt: Date | string;
        updatedAt: Date | string;
    };
};

const deviceSessionsQueryKey = ["auth", "device-sessions"] as const;

/**
 * List the accounts signed in on this device through the Better Auth
 * multi-session plugin.
 */
export const useDeviceSessions = (enabled = true) => {
    return useQuery({
        queryKey: deviceSessionsQueryKey,
        enabled,
        staleTime: 0,
        queryFn: async (): Promise<DeviceSession[]> => {
            const { data, error } = await authClient.multiSession.listDeviceSessions();

            if (error) {
                throw new Error(error.message ?? "Failed to load the signed-in accounts.");
            }

            return (data ?? []) as DeviceSession[];
        },
    });
};

/**
 * Switch the active session to another account signed in on this device.
 */
export const useSwitchAccount = () => {
    const queryClient = useQueryClient();
    const router = useRouter();

    return useMutation({
        mutationFn: async (sessionToken: string) => {
            const { data, error } = await authClient.multiSession.setActive({ sessionToken });

            if (error) {
                throw new Error(error.message ?? "Failed to switch accounts.");
            }

            return data;
        },
        onError: (error: Error) => {
            toast.add({
                type: "error",
                title: "Could not switch account",
                description: error.message,
            });
        },
        onSuccess: () => {
            // Drop any cached data from the previous account before reloading.
            queryClient.clear();
            router.replace("/dashboard");
            router.refresh();
        },
    });
};

/**
 * Remove an account from the device without signing out of the others.
 */
export const useRevokeDeviceSession = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (sessionToken: string) => {
            const { error } = await authClient.multiSession.revoke({ sessionToken });

            if (error) {
                throw new Error(error.message ?? "Failed to remove the account.");
            }
        },
        onError: (error: Error) => {
            toast.add({
                type: "error",
                title: "Could not remove account",
                description: error.message,
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: deviceSessionsQueryKey });
            toast.add({
                type: "success",
                title: "Account removed",
                description: "The account was signed out of this device.",
            });
        },
    });
};
