"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
    Camera,
    Globe,
    KeyRound,
    Laptop,
    LogOut,
    MonitorSmartphone,
    Save,
    Smartphone,
    Trash2,
    TriangleAlert,
    User,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
    useChangePassword,
    useDeleteAvatar,
    useRevokeOtherSessions,
    useRevokeSession,
    type UserSessionItem,
    useUpdateAvatar,
    useUpdateProfile,
    useUserSessions,
} from "@/hooks/use-user-settings";
import authClient from "@/lib/auth-client";
import { avatarUrl, cn, formatDateTime } from "@/lib/utils";

type SettingsTab = "profile" | "password" | "sessions";

type SettingsDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

const profileSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, { message: "Username is required." })
        .max(80, { message: "Username must be at most 80 characters." }),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const changePasswordSchema = z
    .object({
        currentPassword: z.string().min(1, { message: "Current password is required." }),
        newPassword: z
            .string()
            .min(8, { message: "New password must be at least 8 characters long." })
            .max(128, { message: "New password must be at most 128 characters long." }),
        confirmPassword: z.string().min(1, { message: "Please confirm your new password." }),
        revokeOtherSessions: z.boolean(),
    })
    .refine(values => values.newPassword === values.confirmPassword, {
        message: "Passwords do not match.",
        path: ["confirmPassword"],
    });

type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

const parseUserAgent = (userAgent?: string | null): { label: string; isMobile: boolean } => {
    if (!userAgent) {
        return { label: "Unknown device", isMobile: false };
    }

    const isMobile = /Mobile|Android|iPhone|iPad|iPod/i.test(userAgent);

    let browser = "Browser";
    if (/Edg\//i.test(userAgent)) {
        browser = "Edge";
    } else if (/OPR\/|Opera/i.test(userAgent)) {
        browser = "Opera";
    } else if (/Chrome\//i.test(userAgent)) {
        browser = "Chrome";
    } else if (/Firefox\//i.test(userAgent)) {
        browser = "Firefox";
    } else if (/Safari\//i.test(userAgent)) {
        browser = "Safari";
    }

    let os = "";
    if (/Windows/i.test(userAgent)) {
        os = "Windows";
    } else if (/iPhone|iPad|iPod/i.test(userAgent)) {
        os = "iOS";
    } else if (/Mac OS X|Macintosh/i.test(userAgent)) {
        os = "macOS";
    } else if (/Android/i.test(userAgent)) {
        os = "Android";
    } else if (/Linux/i.test(userAgent)) {
        os = "Linux";
    }

    return {
        label: os ? `${browser} on ${os}` : browser,
        isMobile,
    };
};

type SessionRowProps = {
    item: UserSessionItem;
    isCurrent: boolean;
    isRevoking: boolean;
    disabled: boolean;
    onRevoke: (token: string) => void;
};

const SessionRow = ({ item, isCurrent, isRevoking, disabled, onRevoke }: SessionRowProps) => {
    const { label, isMobile } = parseUserAgent(item.userAgent);
    const DeviceIcon = !item.userAgent ? Globe : isMobile ? Smartphone : Laptop;

    return (
        <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <div className="flex min-w-0 items-start gap-3">
                <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <DeviceIcon className="size-4" />
                </div>
                <div className="grid min-w-0 flex-1 gap-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-medium">{label}</span>
                        {isCurrent && <Badge variant="secondary">Current</Badge>}
                    </div>
                    <span className="truncate text-xs text-muted-foreground">
                        {item.ipAddress ? `IP: ${item.ipAddress}` : "IP address unavailable"} · Signed in{" "}
                        {formatDateTime(item.createdAt)}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                        Expires {formatDateTime(item.expiresAt)}
                    </span>
                </div>
            </div>
            {!isCurrent && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onRevoke(item.token)}
                    disabled={disabled || isRevoking}
                >
                    {isRevoking ? <Spinner data-icon="inline-start" /> : <LogOut />}
                    Revoke
                </Button>
            )}
        </div>
    );
};

const SettingsDialog = ({ open, onOpenChange }: SettingsDialogProps) => {
    const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const { data: session } = authClient.useSession();
    const updateProfile = useUpdateProfile();
    const updateAvatar = useUpdateAvatar();
    const deleteAvatar = useDeleteAvatar();
    const changePassword = useChangePassword();
    const userSessions = useUserSessions(open && activeTab === "sessions");
    const revokeSession = useRevokeSession();
    const revokeOtherSessions = useRevokeOtherSessions();

    const user = session?.user;
    const currentSessionToken = session?.session?.token;
    const currentSessionId = session?.session?.id;

    const profileForm = useForm<ProfileFormValues>({
        resolver: zodResolver(profileSchema),
        defaultValues: {
            name: user?.name ?? "",
        },
    });

    const passwordForm = useForm<ChangePasswordFormValues>({
        resolver: zodResolver(changePasswordSchema),
        defaultValues: {
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
            revokeOtherSessions: false,
        },
    });

    useEffect(() => {
        if (open && user) {
            profileForm.reset({ name: user.name });
        }
    }, [open, user, profileForm]);

    if (!user) {
        return null;
    }

    const userAvatarUrl = user.image ? avatarUrl(user.id, user.image) : undefined;
    const isAvatarBusy = updateAvatar.isPending || deleteAvatar.isPending;

    const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";

        if (!file) {
            return;
        }

        updateAvatar.mutate(file);
    };

    const handleProfileSubmit = (values: ProfileFormValues) => {
        updateProfile.mutate({ name: values.name });
    };

    const handlePasswordSubmit = (values: ChangePasswordFormValues) => {
        changePassword.mutate(
            {
                currentPassword: values.currentPassword,
                newPassword: values.newPassword,
                revokeOtherSessions: values.revokeOtherSessions,
            },
            {
                onSuccess: () => {
                    passwordForm.reset();
                },
            },
        );
    };

    const sessions = userSessions.data ?? [];
    const otherSessions = sessions.filter(item => item.token !== currentSessionToken && item.id !== currentSessionId);

    const tabs: { id: SettingsTab; label: string; icon: typeof User }[] = [
        { id: "profile", label: "Profile", icon: User },
        { id: "password", label: "Password", icon: KeyRound },
        { id: "sessions", label: "Sessions", icon: MonitorSmartphone },
    ];

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Account settings</DialogTitle>
                    <DialogDescription>Manage your profile, avatar, password, and active sessions.</DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1" role="tablist">
                    {tabs.map(tab => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;

                        return (
                            <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setActiveTab(tab.id)}
                                className={cn(
                                    "flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                                    isActive
                                        ? "bg-background text-foreground shadow-xs"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                <Icon className="size-3.5" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {activeTab === "profile" && (
                    <>
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center gap-4 rounded-lg border bg-muted/20 p-3">
                                <Avatar key={userAvatarUrl ?? "fallback"} className="size-14 rounded-lg">
                                    <AvatarImage alt={user.name} src={userAvatarUrl} />
                                    <AvatarFallback className="rounded-lg text-base">
                                        {user.name?.[0]?.toUpperCase() ?? "?"}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                    <div className="flex flex-col">
                                        <span className="text-sm font-medium">Profile picture</span>
                                        <span className="text-xs text-muted-foreground">
                                            Upload a square image (JPG, PNG, or WebP).
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={handleAvatarChange}
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={isAvatarBusy}
                                            onClick={() => fileInputRef.current?.click()}
                                        >
                                            {updateAvatar.isPending ? <Spinner data-icon="inline-start" /> : <Camera />}
                                            Change avatar
                                        </Button>
                                        {user.image && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                disabled={isAvatarBusy}
                                                onClick={() => deleteAvatar.mutate()}
                                            >
                                                {deleteAvatar.isPending ? (
                                                    <Spinner data-icon="inline-start" />
                                                ) : (
                                                    <Trash2 />
                                                )}
                                                Remove
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            <form id="form-settings-profile" onSubmit={profileForm.handleSubmit(handleProfileSubmit)}>
                                <FieldGroup>
                                    <Controller
                                        name="name"
                                        control={profileForm.control}
                                        render={({ field, fieldState }) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel htmlFor="form-settings-username">Username</FieldLabel>
                                                <Input
                                                    {...field}
                                                    id="form-settings-username"
                                                    aria-invalid={fieldState.invalid}
                                                    autoComplete="name"
                                                    placeholder="Your username"
                                                />
                                                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                            </Field>
                                        )}
                                    />
                                    <Field data-disabled="true">
                                        <FieldLabel htmlFor="form-settings-email">Email</FieldLabel>
                                        <Input
                                            id="form-settings-email"
                                            type="email"
                                            value={user.email}
                                            disabled
                                            readOnly
                                        />
                                        <FieldDescription>Your email address cannot be changed.</FieldDescription>
                                    </Field>
                                </FieldGroup>
                            </form>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                                disabled={updateProfile.isPending}
                            >
                                Close
                            </Button>
                            <Button
                                form="form-settings-profile"
                                type="submit"
                                disabled={updateProfile.isPending || !profileForm.formState.isDirty}
                            >
                                {updateProfile.isPending ? <Spinner data-icon="inline-start" /> : <Save />}
                                Save changes
                            </Button>
                        </DialogFooter>
                    </>
                )}

                {activeTab === "password" && (
                    <>
                        <form id="form-settings-password" onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)}>
                            <FieldGroup>
                                <Controller
                                    name="currentPassword"
                                    control={passwordForm.control}
                                    render={({ field, fieldState }) => (
                                        <Field data-invalid={fieldState.invalid}>
                                            <FieldLabel htmlFor="form-settings-current-password">
                                                Current password
                                            </FieldLabel>
                                            <Input
                                                {...field}
                                                id="form-settings-current-password"
                                                type="password"
                                                autoComplete="current-password"
                                                aria-invalid={fieldState.invalid}
                                                placeholder="Enter your current password"
                                            />
                                            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                        </Field>
                                    )}
                                />
                                <Controller
                                    name="newPassword"
                                    control={passwordForm.control}
                                    render={({ field, fieldState }) => (
                                        <Field data-invalid={fieldState.invalid}>
                                            <FieldLabel htmlFor="form-settings-new-password">New password</FieldLabel>
                                            <Input
                                                {...field}
                                                id="form-settings-new-password"
                                                type="password"
                                                autoComplete="new-password"
                                                aria-invalid={fieldState.invalid}
                                                placeholder="At least 8 characters"
                                            />
                                            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                        </Field>
                                    )}
                                />
                                <Controller
                                    name="confirmPassword"
                                    control={passwordForm.control}
                                    render={({ field, fieldState }) => (
                                        <Field data-invalid={fieldState.invalid}>
                                            <FieldLabel htmlFor="form-settings-confirm-password">
                                                Confirm new password
                                            </FieldLabel>
                                            <Input
                                                {...field}
                                                id="form-settings-confirm-password"
                                                type="password"
                                                autoComplete="new-password"
                                                aria-invalid={fieldState.invalid}
                                                placeholder="Re-enter your new password"
                                            />
                                            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                        </Field>
                                    )}
                                />
                                <Controller
                                    name="revokeOtherSessions"
                                    control={passwordForm.control}
                                    render={({ field }) => (
                                        <Field orientation="horizontal">
                                            <Checkbox
                                                id="form-settings-revoke-other-sessions"
                                                checked={field.value}
                                                onCheckedChange={checked => field.onChange(Boolean(checked))}
                                            />
                                            <FieldContent>
                                                <FieldLabel htmlFor="form-settings-revoke-other-sessions">
                                                    Revoke other sessions
                                                </FieldLabel>
                                                <FieldDescription>
                                                    Sign out of all other devices after changing your password.
                                                </FieldDescription>
                                            </FieldContent>
                                        </Field>
                                    )}
                                />
                            </FieldGroup>
                        </form>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                                disabled={changePassword.isPending}
                            >
                                Close
                            </Button>
                            <Button form="form-settings-password" type="submit" disabled={changePassword.isPending}>
                                {changePassword.isPending ? <Spinner data-icon="inline-start" /> : <KeyRound />}
                                Update password
                            </Button>
                        </DialogFooter>
                    </>
                )}

                {activeTab === "sessions" && (
                    <>
                        <div className="flex flex-col gap-3">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-muted-foreground">
                                    Devices currently signed in to your account
                                </span>
                                {otherSessions.length > 0 && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="xs"
                                        onClick={() => revokeOtherSessions.mutate()}
                                        disabled={revokeOtherSessions.isPending || revokeSession.isPending}
                                    >
                                        {revokeOtherSessions.isPending ? (
                                            <Spinner data-icon="inline-start" />
                                        ) : (
                                            <LogOut />
                                        )}
                                        Revoke other sessions
                                    </Button>
                                )}
                            </div>

                            {userSessions.isPending ? (
                                <div className="flex flex-col gap-2">
                                    {Array.from({ length: 2 }).map((_, index) => (
                                        <div key={index} className="flex items-center gap-3 rounded-lg border p-3">
                                            <Skeleton className="size-9 rounded-lg" />
                                            <div className="flex flex-1 flex-col gap-1.5">
                                                <Skeleton className="h-3.5 w-32" />
                                                <Skeleton className="h-3 w-48" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : userSessions.isError ? (
                                <Empty className="border">
                                    <EmptyHeader>
                                        <EmptyMedia variant="icon">
                                            <TriangleAlert />
                                        </EmptyMedia>
                                        <EmptyTitle>Could not load sessions</EmptyTitle>
                                        <EmptyDescription>{userSessions.error.message}</EmptyDescription>
                                    </EmptyHeader>
                                    <EmptyContent>
                                        <Button variant="outline" size="sm" onClick={() => userSessions.refetch()}>
                                            Try again
                                        </Button>
                                    </EmptyContent>
                                </Empty>
                            ) : sessions.length === 0 ? (
                                <div className="rounded-lg border bg-muted/20 p-4 text-center text-xs text-muted-foreground">
                                    No active sessions found.
                                </div>
                            ) : (
                                <div className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-0.5">
                                    {sessions.map(item => (
                                        <SessionRow
                                            key={item.id}
                                            item={item}
                                            isCurrent={
                                                item.token === currentSessionToken || item.id === currentSessionId
                                            }
                                            isRevoking={
                                                revokeSession.isPending && revokeSession.variables === item.token
                                            }
                                            disabled={revokeOtherSessions.isPending}
                                            onRevoke={token => revokeSession.mutate(token)}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                Close
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default SettingsDialog;
