"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { BriefcaseBusiness, CheckCircle2, Clock, Send, XCircle } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import {
    type CreateRegistrationInput,
    type OwnerRegistration,
    type RegistrationStatus,
    useOwnerRegistrationById,
} from "@/hooks/use-owner-registrations";
import { avatarUrl, formatDateTime } from "@/lib/utils";

export const registrationSchema = z.object({
    businessName: z
        .string()
        .trim()
        .min(2, { message: "Business name must be at least 2 characters." })
        .max(120, { message: "Business name must be at most 120 characters." }),
    businessAddress: z
        .string()
        .trim()
        .min(5, { message: "Business address must be at least 5 characters." })
        .max(255, { message: "Business address must be at most 255 characters." }),
    businessPhone: z
        .string()
        .trim()
        .min(8, { message: "Please enter a valid phone number." })
        .max(20, { message: "Phone number must be at most 20 characters." }),
});

export type RegistrationFormValues = z.infer<typeof registrationSchema>;

export const RegistrationStatusBadge = ({ status }: { status: RegistrationStatus }) => {
    if (status === "approved") {
        return (
            <Badge
                variant="outline"
                className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
            >
                <CheckCircle2 />
                Approved
            </Badge>
        );
    }

    if (status === "rejected") {
        return (
            <Badge variant="destructive">
                <XCircle />
                Rejected
            </Badge>
        );
    }

    return (
        <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <Clock />
            Pending
        </Badge>
    );
};

type CreateRegistrationDialogProps = {
    onClose: () => void;
    isPending: boolean;
    onSubmit: (values: CreateRegistrationInput) => void;
};

export const CreateRegistrationDialog = ({ onClose, isPending, onSubmit }: CreateRegistrationDialogProps) => {
    const { control, handleSubmit } = useForm<RegistrationFormValues>({
        resolver: zodResolver(registrationSchema),
        defaultValues: {
            businessName: "",
            businessAddress: "",
            businessPhone: "",
        },
    });

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Request owner registration</DialogTitle>
                    <DialogDescription>
                        Provide your restaurant or business information to apply for a POI Owner account.
                    </DialogDescription>
                </DialogHeader>
                <form id="form-create-registration" onSubmit={handleSubmit(onSubmit)}>
                    <FieldGroup>
                        <Controller
                            name="businessName"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-reg-business-name">Business name</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-reg-business-name"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Ba Sau Restaurant"
                                        autoFocus
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="businessAddress"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-reg-business-address">Business address</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-reg-business-address"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="123 Ton Dan, District 4"
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="businessPhone"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-reg-business-phone">Business phone</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-reg-business-phone"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="+84901234567"
                                        type="tel"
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
                    <Button form="form-create-registration" type="submit" disabled={isPending}>
                        {isPending ? <Spinner data-icon="inline-start" /> : <Send />}
                        Submit application
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

type ReviewRegistrationDialogProps = {
    mode: "approve" | "reject";
    registration: OwnerRegistration;
    onClose: () => void;
    isPending: boolean;
    onSubmit: (adminNote: string) => void;
};

export const ReviewRegistrationDialog = ({
    mode,
    registration,
    onClose,
    isPending,
    onSubmit,
}: ReviewRegistrationDialogProps) => {
    const [adminNote, setAdminNote] = useState(
        typeof registration.adminNote === "string" ? registration.adminNote : "",
    );

    const isApprove = mode === "approve";

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{isApprove ? "Approve owner registration" : "Reject owner registration"}</DialogTitle>
                    <DialogDescription>
                        {isApprove
                            ? `Approve ${registration.businessName} and grant POI Owner permissions to the applicant.`
                            : `Reject the owner registration application for ${registration.businessName}.`}
                    </DialogDescription>
                </DialogHeader>
                <FieldGroup>
                    <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                        <div className="font-medium">{registration.businessName}</div>
                        <div className="text-xs text-muted-foreground">{registration.businessAddress}</div>
                        <div className="mt-1 text-xs text-muted-foreground">{registration.businessPhone}</div>
                    </div>
                    <Field>
                        <FieldLabel htmlFor="form-review-registration-note">Admin note</FieldLabel>
                        <Textarea
                            id="form-review-registration-note"
                            value={adminNote}
                            onChange={event => setAdminNote(event.target.value)}
                            placeholder={
                                isApprove
                                    ? "Approved after review."
                                    : "Please provide a reason for rejecting this application..."
                            }
                            rows={3}
                            autoFocus
                        />
                    </Field>
                </FieldGroup>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button
                        variant={isApprove ? "default" : "destructive"}
                        onClick={() => onSubmit(adminNote)}
                        disabled={isPending}
                    >
                        {isPending ? <Spinner data-icon="inline-start" /> : isApprove ? <CheckCircle2 /> : <XCircle />}
                        {isApprove ? "Approve registration" : "Reject registration"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

type RegistrationDetailDialogProps = {
    registration: OwnerRegistration;
    isAdmin: boolean;
    onClose: () => void;
    onApprove?: (registration: OwnerRegistration) => void;
    onReject?: (registration: OwnerRegistration) => void;
};

export const RegistrationDetailDialog = ({
    registration,
    isAdmin,
    onClose,
    onApprove,
    onReject,
}: RegistrationDetailDialogProps) => {
    const detailQuery = useOwnerRegistrationById(registration.id);
    const data = detailQuery.data ?? registration;
    const owner = registration.owner ?? data.owner;
    const ownerAvatar = owner?.image ? avatarUrl(owner.id, String(owner.image)) : undefined;

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <BriefcaseBusiness className="size-4 text-primary" />
                        Registration details
                    </DialogTitle>
                    <DialogDescription>Application ID: {data.id}</DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-4 text-sm">
                    <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/30 p-3">
                        <div className="flex flex-col gap-0.5">
                            <span className="text-xs text-muted-foreground">Status</span>
                            <span className="font-medium capitalize">{data.status}</span>
                        </div>
                        <RegistrationStatusBadge status={data.status} />
                    </div>

                    {owner && (
                        <div className="flex flex-col gap-1.5">
                            <span className="text-xs font-medium text-muted-foreground">Applicant</span>
                            <div className="flex items-center gap-3 rounded-lg border p-3">
                                <Avatar>
                                    <AvatarImage alt={owner.name} src={ownerAvatar} />
                                    <AvatarFallback>{owner.name[0]?.toUpperCase() ?? "U"}</AvatarFallback>
                                </Avatar>
                                <div className="flex min-w-0 flex-col">
                                    <span className="truncate font-medium">{owner.name}</span>
                                    <span className="truncate text-xs text-muted-foreground">ID: {owner.id}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    <Separator />

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="flex flex-col gap-1">
                            <span className="text-xs text-muted-foreground">Business name</span>
                            <span className="font-medium">{data.businessName}</span>
                        </div>
                        <div className="flex flex-col gap-1">
                            <span className="text-xs text-muted-foreground">Business phone</span>
                            <span className="font-medium">{data.businessPhone}</span>
                        </div>
                        <div className="flex flex-col gap-1 sm:col-span-2">
                            <span className="text-xs text-muted-foreground">Business address</span>
                            <span className="font-medium">{data.businessAddress}</span>
                        </div>
                        <div className="flex flex-col gap-1 sm:col-span-2">
                            <span className="text-xs text-muted-foreground">Submitted at</span>
                            <span>{formatDateTime(data.createdAt)}</span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-1">
                        <span className="text-xs text-muted-foreground">Admin note</span>
                        <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                            {typeof data.adminNote === "string" && data.adminNote.trim()
                                ? data.adminNote
                                : "No admin note provided."}
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    {isAdmin && data.status === "pending" && (
                        <>
                            <Button
                                variant="destructive"
                                onClick={() => {
                                    onClose();
                                    onReject?.(data);
                                }}
                            >
                                <XCircle />
                                Reject
                            </Button>
                            <Button
                                onClick={() => {
                                    onClose();
                                    onApprove?.(data);
                                }}
                            >
                                <CheckCircle2 />
                                Approve
                            </Button>
                        </>
                    )}
                    <Button variant="outline" onClick={onClose}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
