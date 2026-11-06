"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Save } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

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
import { roleOptions } from "@/configs/roles";
import type { AdminUser } from "@/hooks/use-admin-users";

const createUserSchema = z.object({
    name: z.string().trim().min(1, { message: "Name is required." }),
    email: z.email({ message: "Please enter a valid email address." }),
    password: z
        .string()
        .min(8, { message: "Password must be at least 8 characters long." })
        .max(128, { message: "Password must be at most 128 characters long." }),
    role: z.enum(["admin", "poiOwner", "user"]),
});

const editUserSchema = z.object({
    name: z.string().trim().min(1, { message: "Name is required." }),
    email: z.email({ message: "Please enter a valid email address." }),
});

type CreateUserValues = z.infer<typeof createUserSchema>;
type EditUserValues = z.infer<typeof editUserSchema>;

type CreateUserDialogProps = {
    onClose: () => void;
    isPending: boolean;
    onSubmit: (values: CreateUserValues) => void;
};

export const CreateUserDialog = ({ onClose, isPending, onSubmit }: CreateUserDialogProps) => {
    const { control, handleSubmit } = useForm<CreateUserValues>({
        resolver: zodResolver(createUserSchema),
        defaultValues: {
            name: "",
            email: "",
            password: "",
            role: "user",
        },
    });

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Create user</DialogTitle>
                    <DialogDescription>
                        Add a new account and assign its initial role. The user can sign in with the password you set.
                    </DialogDescription>
                </DialogHeader>
                <form id="form-create-user" onSubmit={handleSubmit(onSubmit)}>
                    <FieldGroup>
                        <Controller
                            name="name"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-user-name">Name</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-user-name"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Jane Doe"
                                        autoComplete="name"
                                        autoFocus
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="email"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-user-email">Email</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-user-email"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="jane@example.com"
                                        autoComplete="email"
                                        type="email"
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="password"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-user-password">Password</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-user-password"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="At least 8 characters"
                                        autoComplete="new-password"
                                        type="password"
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="role"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-user-role">Role</FieldLabel>
                                    <Select
                                        name={field.name}
                                        value={field.value}
                                        onValueChange={value => field.onChange(value)}
                                        items={roleOptions}
                                    >
                                        <SelectTrigger id="form-create-user-role" className="w-full">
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
                    <Button form="form-create-user" type="submit" disabled={isPending}>
                        {isPending ? <Spinner data-icon="inline-start" /> : <Plus />}
                        Create user
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

type EditUserDialogProps = {
    user: AdminUser;
    onClose: () => void;
    isPending: boolean;
    onSubmit: (values: EditUserValues) => void;
};

export const EditUserDialog = ({ user, onClose, isPending, onSubmit }: EditUserDialogProps) => {
    const { control, handleSubmit } = useForm<EditUserValues>({
        resolver: zodResolver(editUserSchema),
        defaultValues: {
            name: user.name,
            email: user.email,
        },
    });

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Edit user</DialogTitle>
                    <DialogDescription>Update the profile details for {user.name}.</DialogDescription>
                </DialogHeader>
                <form id="form-edit-user" onSubmit={handleSubmit(onSubmit)}>
                    <FieldGroup>
                        <Controller
                            name="name"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-edit-user-name">Name</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-edit-user-name"
                                        aria-invalid={fieldState.invalid}
                                        autoComplete="name"
                                        autoFocus
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="email"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-edit-user-email">Email</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-edit-user-email"
                                        aria-invalid={fieldState.invalid}
                                        autoComplete="email"
                                        type="email"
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
                    <Button form="form-edit-user" type="submit" disabled={isPending}>
                        {isPending ? <Spinner data-icon="inline-start" /> : <Save />}
                        Save changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
