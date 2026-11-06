"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { toast } from "@/components/ui/toast";
import type { UserRole } from "@/configs/roles";
import authClient from "@/lib/auth-client";

export type AdminUser = {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    image?: string | null;
    role?: string | null;
    banned?: boolean | null;
    banReason?: string | null;
    banExpires?: Date | string | null;
    createdAt: Date | string;
    updatedAt: Date | string;
};

export type AdminUsersParams = {
    page: number;
    pageSize: number;
    search: string;
    searchField: "email" | "name";
    role: string;
    sortBy: string;
    sortDirection: "asc" | "desc";
};

export type AdminUsersResult = {
    users: AdminUser[];
    total: number;
    limit?: number;
    offset?: number;
};

export type CreateAdminUserInput = {
    name: string;
    email: string;
    password: string;
    role: UserRole;
};

export type UpdateAdminUserInput = {
    userId: string;
    name: string;
    email: string;
};

export type BanAdminUserInput = {
    userId: string;
    banReason?: string;
    banExpiresIn?: number;
};

const adminUsersKey = ["admin", "users"] as const;

export const adminUsersQueryKey = (params: AdminUsersParams) => [...adminUsersKey, params] as const;

/**
 * Query the paginated user list from the Better Auth admin plugin.
 */
export const useAdminUsers = (params: AdminUsersParams) => {
    return useQuery({
        queryKey: adminUsersQueryKey(params),
        queryFn: async (): Promise<AdminUsersResult> => {
            const { data, error } = await authClient.admin.listUsers({
                query: {
                    limit: params.pageSize,
                    offset: (params.page - 1) * params.pageSize,
                    sortBy: params.sortBy,
                    sortDirection: params.sortDirection,
                    ...(params.search
                        ? {
                              searchValue: params.search,
                              searchField: params.searchField,
                              searchOperator: "contains",
                          }
                        : {}),
                    ...(params.role !== "all"
                        ? {
                              filterField: "role",
                              filterValue: params.role,
                              filterOperator: "eq",
                          }
                        : {}),
                },
            });

            if (error) {
                throw new Error(error.message ?? "Failed to load users.");
            }

            return data as AdminUsersResult;
        },
        placeholderData: keepPreviousData,
    });
};

const useAdminMutation = <TData, TVariables>(
    mutationFn: (variables: TVariables) => Promise<TData>,
    successTitle: string,
) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn,
        onError: (error: Error) => {
            toast.add({
                type: "error",
                title: "Action failed",
                description: error.message,
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminUsersKey });
            toast.add({
                type: "success",
                title: successTitle,
            });
        },
    });
};

export const useCreateAdminUser = () =>
    useAdminMutation(async (input: CreateAdminUserInput) => {
        const { data, error } = await authClient.admin.createUser({
            name: input.name,
            email: input.email,
            password: input.password,
            role: input.role,
        });

        if (error) {
            throw new Error(error.message ?? "Failed to create the user.");
        }

        return data;
    }, "User created");

export const useUpdateAdminUser = () =>
    useAdminMutation(async (input: UpdateAdminUserInput) => {
        const { data, error } = await authClient.admin.updateUser({
            userId: input.userId,
            data: {
                name: input.name,
                email: input.email,
            },
        });

        if (error) {
            throw new Error(error.message ?? "Failed to update the user.");
        }

        return data;
    }, "User updated");

export const useSetAdminUserRole = () =>
    useAdminMutation(async (input: { userId: string; role: UserRole }) => {
        const { data, error } = await authClient.admin.setRole({
            userId: input.userId,
            role: input.role,
        });

        if (error) {
            throw new Error(error.message ?? "Failed to change the user role.");
        }

        return data;
    }, "Role updated");

export const useBanAdminUser = () =>
    useAdminMutation(async (input: BanAdminUserInput) => {
        const { data, error } = await authClient.admin.banUser({
            userId: input.userId,
            banReason: input.banReason,
            banExpiresIn: input.banExpiresIn,
        });

        if (error) {
            throw new Error(error.message ?? "Failed to ban the user.");
        }

        return data;
    }, "User banned");

export const useUnbanAdminUser = () =>
    useAdminMutation(async (input: { userId: string }) => {
        const { data, error } = await authClient.admin.unbanUser({
            userId: input.userId,
        });

        if (error) {
            throw new Error(error.message ?? "Failed to unban the user.");
        }

        return data;
    }, "User unbanned");

export const useSetAdminUserPassword = () =>
    useAdminMutation(async (input: { userId: string; newPassword: string }) => {
        const { data, error } = await authClient.admin.setUserPassword({
            userId: input.userId,
            newPassword: input.newPassword,
        });

        if (error) {
            throw new Error(error.message ?? "Failed to reset the user password.");
        }

        return data;
    }, "Password updated");

export const useRevokeAdminUserSessions = () =>
    useAdminMutation(async (input: { userId: string }) => {
        const { data, error } = await authClient.admin.revokeUserSessions({
            userId: input.userId,
        });

        if (error) {
            throw new Error(error.message ?? "Failed to revoke the user sessions.");
        }

        return data;
    }, "Sessions revoked");

export const useDeleteAdminUser = () =>
    useAdminMutation(async (input: { userId: string }) => {
        const { data, error } = await authClient.admin.removeUser({
            userId: input.userId,
        });

        if (error) {
            throw new Error(error.message ?? "Failed to delete the user.");
        }

        return data;
    }, "User deleted");

export const useImpersonateAdminUser = () => {
    const queryClient = useQueryClient();
    const router = useRouter();

    return useMutation({
        mutationFn: async (userId: string) => {
            const { data, error } = await authClient.admin.impersonateUser({
                userId,
            });

            if (error) {
                throw new Error(error.message ?? "Failed to impersonate the user.");
            }

            return data;
        },
        onError: (error: Error) => {
            toast.add({
                type: "error",
                title: "Action failed",
                description: error.message,
            });
        },
        onSuccess: () => {
            queryClient.clear();
            toast.add({
                type: "success",
                title: "Impersonation started",
                description: "You are now signed in as the selected user.",
            });
            router.replace("/dashboard");
        },
    });
};
