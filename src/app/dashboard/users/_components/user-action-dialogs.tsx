"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Ban, KeyRound, ShieldCheck, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogMedia,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { roleOptions, type UserRole } from "@/configs/roles";
import type { AdminUser, BanAdminUserInput } from "@/hooks/use-admin-users";

type ChangeRoleDialogProps = {
    user: AdminUser;
    onClose: () => void;
    isPending: boolean;
    onSubmit: (role: UserRole) => void;
};

export const ChangeRoleDialog = ({ user, onClose, isPending, onSubmit }: ChangeRoleDialogProps) => {
    const initialRole = (user.role ?? "user").split(",")[0] as UserRole;
    const [role, setRole] = useState<UserRole>(
        roleOptions.some(option => option.value === initialRole) ? initialRole : "user",
    );

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Change role</DialogTitle>
                    <DialogDescription>
                        Choose the new role for {user.name}. This takes effect on their next request.
                    </DialogDescription>
                </DialogHeader>
                <Field>
                    <FieldLabel htmlFor="form-change-role-role">Role</FieldLabel>
                    <Select
                        value={role}
                        onValueChange={value => setRole((value as UserRole | null) ?? "user")}
                        items={roleOptions}
                    >
                        <SelectTrigger id="form-change-role-role" className="w-full">
                            <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                        <SelectContent>
                            {roleOptions.map(option => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </Field>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button onClick={() => onSubmit(role)} disabled={isPending}>
                        {isPending ? <Spinner data-icon="inline-start" /> : <ShieldCheck />}
                        Save role
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const resetPasswordSchema = z
    .object({
        password: z
            .string()
            .min(8, { message: "Password must be at least 8 characters long." })
            .max(128, { message: "Password must be at most 128 characters long." }),
        confirmPassword: z.string().min(1, { message: "Please confirm the password." }),
    })
    .refine(values => values.password === values.confirmPassword, {
        message: "Passwords do not match.",
        path: ["confirmPassword"],
    });

type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

type ResetPasswordDialogProps = {
    user: AdminUser;
    onClose: () => void;
    isPending: boolean;
    onSubmit: (newPassword: string) => void;
};

export const ResetPasswordDialog = ({ user, onClose, isPending, onSubmit }: ResetPasswordDialogProps) => {
    const { control, handleSubmit } = useForm<ResetPasswordValues>({
        resolver: zodResolver(resetPasswordSchema),
        defaultValues: {
            password: "",
            confirmPassword: "",
        },
    });

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Reset password</DialogTitle>
                    <DialogDescription>
                        Set a new password for {user.name}. Existing sessions will keep working until they expire.
                    </DialogDescription>
                </DialogHeader>
                <form id="form-reset-password" onSubmit={handleSubmit(values => onSubmit(values.password))}>
                    <FieldGroup>
                        <Controller
                            name="password"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-reset-password-password">New password</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-reset-password-password"
                                        aria-invalid={fieldState.invalid}
                                        autoComplete="new-password"
                                        type="password"
                                        autoFocus
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="confirmPassword"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-reset-password-confirm">Confirm password</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-reset-password-confirm"
                                        aria-invalid={fieldState.invalid}
                                        autoComplete="new-password"
                                        type="password"
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                    </FieldGroup>
                </form>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button form="form-reset-password" type="submit" disabled={isPending}>
                        {isPending ? <Spinner data-icon="inline-start" /> : <KeyRound />}
                        Reset password
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const banDurationOptions = [
    { value: "0", label: "Permanent" },
    { value: "86400", label: "1 day" },
    { value: "604800", label: "7 days" },
    { value: "2592000", label: "30 days" },
] as const;

type BanUserDialogProps = {
    user: AdminUser;
    onClose: () => void;
    isPending: boolean;
    onSubmit: (values: Omit<BanAdminUserInput, "userId">) => void;
};

export const BanUserDialog = ({ user, onClose, isPending, onSubmit }: BanUserDialogProps) => {
    const [banReason, setBanReason] = useState("");
    const [duration, setDuration] = useState("0");

    const handleSubmit = () => {
        const banExpiresIn = Number(duration);

        onSubmit({
            banReason: banReason.trim() || undefined,
            banExpiresIn: banExpiresIn > 0 ? banExpiresIn : undefined,
        });
    };

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Ban user</DialogTitle>
                    <DialogDescription>
                        Ban {user.name} and revoke all of their active sessions. They will not be able to sign in until
                        the ban is lifted.
                    </DialogDescription>
                </DialogHeader>
                <FieldGroup>
                    <Field>
                        <FieldLabel htmlFor="form-ban-user-reason">Reason</FieldLabel>
                        <Textarea
                            id="form-ban-user-reason"
                            value={banReason}
                            onChange={event => setBanReason(event.target.value)}
                            placeholder="Optional reason shown to the user"
                            rows={3}
                        />
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="form-ban-user-duration">Duration</FieldLabel>
                        <Select
                            value={duration}
                            onValueChange={value => setDuration(value ?? "0")}
                            items={banDurationOptions}
                        >
                            <SelectTrigger id="form-ban-user-duration" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {banDurationOptions.map(option => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>
                </FieldGroup>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button variant="destructive" onClick={handleSubmit} disabled={isPending}>
                        {isPending ? <Spinner data-icon="inline-start" /> : <Ban />}
                        Ban user
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

type ConfirmActionDialogProps = {
    open: boolean;
    title: string;
    description: React.ReactNode;
    confirmLabel: string;
    isPending: boolean;
    destructive?: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
};

export const ConfirmActionDialog = ({
    open,
    title,
    description,
    confirmLabel,
    isPending,
    destructive = false,
    onOpenChange,
    onConfirm,
}: ConfirmActionDialogProps) => {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogMedia>
                        <TriangleAlert className={destructive ? "text-destructive" : undefined} />
                    </AlertDialogMedia>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>{description}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                        variant={destructive ? "destructive" : "default"}
                        onClick={onConfirm}
                        disabled={isPending}
                    >
                        {isPending ? <Spinner data-icon="inline-start" /> : null}
                        {confirmLabel}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};
