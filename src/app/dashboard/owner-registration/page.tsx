"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { BriefcaseBusiness, ChevronLeft, ChevronRight, Plus, RefreshCw, Search, Send } from "lucide-react";
import type { NextPage } from "next";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";

import AppSidebarHeader from "@/components/app-sidebar-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
    getSavedRegistrationIds,
    type OwnerRegistration,
    type RegistrationStatus,
    saveRegistrationId,
    useApproveOwnerRegistration,
    useCreateOwnerRegistration,
    useOwnerRegistrations,
    useRejectOwnerRegistration,
    useSavedOwnerRegistrations,
} from "@/hooks/use-owner-registrations";
import authClient from "@/lib/auth-client";

import {
    CreateRegistrationDialog,
    RegistrationDetailDialog,
    type RegistrationFormValues,
    registrationSchema,
    ReviewRegistrationDialog,
} from "./_components/registration-dialogs";
import RegistrationsTable, { type RegistrationAction } from "./_components/registrations-table";

type DialogState =
    | { type: "create" }
    | { type: "view"; registration: OwnerRegistration }
    | { type: "approve"; registration: OwnerRegistration }
    | { type: "reject"; registration: OwnerRegistration }
    | null;

const statusFilterOptions = [
    { value: "all", label: "All statuses" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
] as const;

const pageSizeOptions = [
    { value: "10", label: "10" },
    { value: "20", label: "20" },
    { value: "50", label: "50" },
] as const;

const Page: NextPage = () => {
    const { data: session, isPending: isSessionPending } = authClient.useSession();
    const userId = session?.user.id;
    const isAdmin = session?.user.role === "admin";

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [statusFilter, setStatusFilter] = useState<RegistrationStatus | "all">("all");
    const [search, setSearch] = useState("");
    const [lookupId, setLookupId] = useState("");
    const [extraIds, setExtraIds] = useState<string[]>([]);
    const [dialog, setDialog] = useState<DialogState>(null);

    const savedIds = useMemo(
        () => Array.from(new Set([...extraIds, ...getSavedRegistrationIds(userId)])),
        [extraIds, userId],
    );

    const registrationsQuery = useOwnerRegistrations({
        limit: pageSize,
        offset: (page - 1) * pageSize,
        status: statusFilter,
        enabled: !isSessionPending && Boolean(session?.user),
    });

    const savedRegistrationsQuery = useSavedOwnerRegistrations(!isAdmin ? savedIds : []);

    const createRegistration = useCreateOwnerRegistration(userId);
    const approveRegistration = useApproveOwnerRegistration();
    const rejectRegistration = useRejectOwnerRegistration();

    const { control, handleSubmit, reset } = useForm<RegistrationFormValues>({
        resolver: zodResolver(registrationSchema),
        defaultValues: {
            businessName: "",
            businessAddress: "",
            businessPhone: "",
        },
    });

    const mergedRegistrations = useMemo(() => {
        const map = new Map<string, OwnerRegistration>();

        for (const item of registrationsQuery.data ?? []) {
            map.set(item.id, item);
        }

        if (!isAdmin) {
            for (const item of savedRegistrationsQuery.data) {
                if (!map.has(item.id)) {
                    map.set(item.id, item);
                }
            }
        }

        const list = Array.from(map.values());
        const query = search.trim().toLowerCase();

        return list.filter(item => {
            if (statusFilter !== "all" && item.status !== statusFilter) {
                return false;
            }

            if (!query) {
                return true;
            }

            return (
                item.businessName.toLowerCase().includes(query) ||
                item.businessAddress.toLowerCase().includes(query) ||
                item.businessPhone.toLowerCase().includes(query) ||
                (item.owner?.name.toLowerCase().includes(query) ?? false)
            );
        });
    }, [isAdmin, registrationsQuery.data, savedRegistrationsQuery.data, search, statusFilter]);

    const closeDialog = () => setDialog(null);

    const handleAction = (action: RegistrationAction, registration: OwnerRegistration) => {
        switch (action) {
            case "view":
                setDialog({ type: "view", registration });
                break;
            case "approve":
                setDialog({ type: "approve", registration });
                break;
            case "reject":
                setDialog({ type: "reject", registration });
                break;
        }
    };

    const handleInlineCreate = (values: RegistrationFormValues) => {
        createRegistration.mutate(values, {
            onSuccess: data => {
                reset();
                setExtraIds(prev => [data.id, ...prev]);
                setDialog({ type: "view", registration: data });
            },
        });
    };

    const handleLookupId = () => {
        const trimmed = lookupId.trim();

        if (!trimmed || !userId) {
            return;
        }

        saveRegistrationId(userId, trimmed);
        setExtraIds(prev => [trimmed, ...prev]);
        setLookupId("");
    };

    const isLoading = isAdmin
        ? registrationsQuery.isLoading
        : registrationsQuery.isLoading && savedRegistrationsQuery.isLoading;
    const isFetching = registrationsQuery.isFetching || savedRegistrationsQuery.isFetching;
    const hasNextPage = (registrationsQuery.data?.length ?? 0) >= pageSize;

    return (
        <div className="flex flex-1 flex-col">
            <AppSidebarHeader title={isAdmin ? "Owner Registrations" : "Owner Registration"}>
                {!isAdmin && (
                    <Button size="sm" onClick={() => setDialog({ type: "create" })}>
                        <Plus />
                        New application
                    </Button>
                )}
            </AppSidebarHeader>

            <div className="flex flex-1 flex-col gap-4 p-4">
                {!isAdmin && (
                    <Card>
                        <CardHeader className="border-b">
                            <CardTitle className="flex items-center gap-2">
                                <BriefcaseBusiness className="size-4 text-primary" />
                                Apply to become a POI Owner
                            </CardTitle>
                            <CardDescription>
                                Submit your restaurant or food business details. An administrator will review your
                                application and grant POI Owner access once approved.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="pt-4">
                            <form
                                id="form-inline-owner-registration"
                                onSubmit={handleSubmit(handleInlineCreate)}
                                className="flex flex-col gap-4"
                            >
                                <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                    <Controller
                                        name="businessName"
                                        control={control}
                                        render={({ field, fieldState }) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel htmlFor="inline-reg-business-name">
                                                    Business name
                                                </FieldLabel>
                                                <Input
                                                    {...field}
                                                    id="inline-reg-business-name"
                                                    aria-invalid={fieldState.invalid}
                                                    placeholder="Ba Sau Restaurant"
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
                                                <FieldLabel htmlFor="inline-reg-business-address">
                                                    Business address
                                                </FieldLabel>
                                                <Input
                                                    {...field}
                                                    id="inline-reg-business-address"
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
                                                <FieldLabel htmlFor="inline-reg-business-phone">
                                                    Business phone
                                                </FieldLabel>
                                                <Input
                                                    {...field}
                                                    id="inline-reg-business-phone"
                                                    aria-invalid={fieldState.invalid}
                                                    placeholder="+84901234567"
                                                    type="tel"
                                                />
                                                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                            </Field>
                                        )}
                                    />
                                </FieldGroup>
                                <div className="flex justify-end">
                                    <Button type="submit" disabled={createRegistration.isPending}>
                                        {createRegistration.isPending ? <Spinner data-icon="inline-start" /> : <Send />}
                                        Submit registration request
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardHeader className="border-b">
                        <CardTitle>{isAdmin ? "All owner registrations" : "Your registration applications"}</CardTitle>
                        <CardDescription>
                            {isAdmin
                                ? "Review and process applications from users requesting POI Owner access."
                                : "Track the status of your owner registration requests and read feedback from the admin team."}
                        </CardDescription>
                        <CardAction>
                            <Badge variant="secondary">{mergedRegistrations.length} shown</Badge>
                        </CardAction>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
                            <div className="relative min-w-0 flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="pl-8"
                                    placeholder={
                                        isAdmin
                                            ? "Search by business name, address, phone, or applicant..."
                                            : "Filter by business name, address, or phone..."
                                    }
                                    value={search}
                                    onChange={event => setSearch(event.target.value)}
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    value={statusFilter}
                                    onValueChange={value => {
                                        setStatusFilter((value as RegistrationStatus | "all" | null) ?? "all");
                                        setPage(1);
                                    }}
                                    items={statusFilterOptions}
                                >
                                    <SelectTrigger size="sm" className="w-36">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {statusFilterOptions.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {(search !== "" || statusFilter !== "all") && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                            setSearch("");
                                            setStatusFilter("all");
                                            setPage(1);
                                        }}
                                    >
                                        Clear
                                    </Button>
                                )}
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Refresh registrations"
                                    onClick={() => {
                                        registrationsQuery.refetch();
                                        if (!isAdmin) {
                                            savedRegistrationsQuery.refetchAll();
                                        }
                                    }}
                                    disabled={isFetching}
                                >
                                    <RefreshCw className={isFetching ? "animate-spin" : undefined} />
                                </Button>
                            </div>
                        </div>

                        {!isAdmin && (
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                <Input
                                    placeholder="Have a registration ID? Enter UUID to track status..."
                                    value={lookupId}
                                    onChange={event => setLookupId(event.target.value)}
                                    className="sm:max-w-sm"
                                />
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleLookupId}
                                    disabled={!lookupId.trim()}
                                >
                                    Track by ID
                                </Button>
                            </div>
                        )}

                        {isAdmin && registrationsQuery.isError && (
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                <span>Failed to load owner registrations.</span>
                                <Button variant="ghost" size="sm" onClick={() => registrationsQuery.refetch()}>
                                    Retry
                                </Button>
                            </div>
                        )}

                        <RegistrationsTable
                            registrations={mergedRegistrations}
                            isLoading={isLoading}
                            isAdmin={isAdmin}
                            onAction={handleAction}
                        />

                        <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">Rows per page</span>
                                <Select
                                    value={String(pageSize)}
                                    onValueChange={value => {
                                        setPageSize(Number(value));
                                        setPage(1);
                                    }}
                                    items={pageSizeOptions}
                                >
                                    <SelectTrigger size="sm" className="w-16">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {pageSizeOptions.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">Page {page}</span>
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Previous page"
                                    onClick={() => setPage(current => Math.max(1, current - 1))}
                                    disabled={page <= 1 || isFetching}
                                >
                                    <ChevronLeft />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Next page"
                                    onClick={() => setPage(current => current + 1)}
                                    disabled={!hasNextPage || isFetching}
                                >
                                    {isFetching ? <Spinner /> : <ChevronRight />}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {dialog?.type === "create" && (
                <CreateRegistrationDialog
                    onClose={closeDialog}
                    isPending={createRegistration.isPending}
                    onSubmit={values =>
                        createRegistration.mutate(values, {
                            onSuccess: data => {
                                setExtraIds(prev => [data.id, ...prev]);
                                closeDialog();
                            },
                        })
                    }
                />
            )}

            {dialog?.type === "view" && (
                <RegistrationDetailDialog
                    registration={dialog.registration}
                    isAdmin={isAdmin}
                    onClose={closeDialog}
                    onApprove={reg => setDialog({ type: "approve", registration: reg })}
                    onReject={reg => setDialog({ type: "reject", registration: reg })}
                />
            )}

            {dialog?.type === "approve" && (
                <ReviewRegistrationDialog
                    mode="approve"
                    registration={dialog.registration}
                    onClose={closeDialog}
                    isPending={approveRegistration.isPending}
                    onSubmit={adminNote =>
                        approveRegistration.mutate(
                            { id: dialog.registration.id, adminNote },
                            { onSuccess: closeDialog },
                        )
                    }
                />
            )}

            {dialog?.type === "reject" && (
                <ReviewRegistrationDialog
                    mode="reject"
                    registration={dialog.registration}
                    onClose={closeDialog}
                    isPending={rejectRegistration.isPending}
                    onSubmit={adminNote =>
                        rejectRegistration.mutate({ id: dialog.registration.id, adminNote }, { onSuccess: closeDialog })
                    }
                />
            )}
        </div>
    );
};

export default Page;
