"use client";

import { CheckCircle2, Clock, Headphones, MapPin, Send, XCircle } from "lucide-react";
import { useState } from "react";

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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useOwnerPoiById, useOwnerPois, usePoiById } from "@/hooks/use-pois";
import { type PoiSubmission, type SubmissionStatus, useSubmissionById } from "@/hooks/use-submissions";
import { avatarUrl, poiImageUrl } from "@/lib/utils";

export const SubmissionStatusBadge = ({ status }: { status: SubmissionStatus }) => {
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

type ReviewSubmissionDialogProps = {
    mode: "approve" | "reject";
    submission: PoiSubmission;
    onClose: () => void;
    isPending: boolean;
    onSubmit: (adminNote: string) => void;
};

export const ReviewSubmissionDialog = ({
    mode,
    submission,
    onClose,
    isPending,
    onSubmit,
}: ReviewSubmissionDialogProps) => {
    const [adminNote, setAdminNote] = useState(typeof submission.adminNote === "string" ? submission.adminNote : "");

    const isApprove = mode === "approve";

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{isApprove ? "Approve POI activation" : "Reject POI activation"}</DialogTitle>
                    <DialogDescription>
                        {isApprove
                            ? `Approve ${submission.poi.name} so it becomes publicly visible to visitors.`
                            : `Reject the activation submission for ${submission.poi.name}.`}
                    </DialogDescription>
                </DialogHeader>
                <FieldGroup>
                    <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                        <div className="font-medium">{submission.poi.name}</div>
                        {submission.owner && (
                            <div className="text-xs text-muted-foreground">Owner: {submission.owner.name}</div>
                        )}
                        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                            <span>{submission.poi.visitCount} visits</span>
                            <span>·</span>
                            <span>{submission.poi.listenCount} listens</span>
                        </div>
                    </div>
                    <Field>
                        <FieldLabel htmlFor="form-review-submission-note">Admin note</FieldLabel>
                        <Textarea
                            id="form-review-submission-note"
                            value={adminNote}
                            onChange={event => setAdminNote(event.target.value)}
                            placeholder={
                                isApprove
                                    ? "Approved after review."
                                    : "Provide feedback so the owner knows what to update..."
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
                        {isApprove ? "Approve submission" : "Reject submission"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

type SubmissionDetailDialogProps = {
    submission: PoiSubmission;
    isAdmin: boolean;
    onClose: () => void;
    onApprove?: (submission: PoiSubmission) => void;
    onReject?: (submission: PoiSubmission) => void;
};

export const SubmissionDetailDialog = ({
    submission,
    isAdmin,
    onClose,
    onApprove,
    onReject,
}: SubmissionDetailDialogProps) => {
    const detailQuery = useSubmissionById(submission.id);
    const data = detailQuery.data ?? submission;
    const owner = submission.owner ?? data.owner;
    const adminPoiDetailQuery = usePoiById(isAdmin ? data.poi.id : null, isAdmin ? owner?.id : null);
    const ownerPoiDetailQuery = useOwnerPoiById(isAdmin ? null : data.poi.id);
    const poiDetailQuery = isAdmin ? adminPoiDetailQuery : ownerPoiDetailQuery;
    const poiDetail = poiDetailQuery.data;
    const ownerAvatar = owner?.image ? avatarUrl(owner.id, String(owner.image)) : undefined;

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <MapPin className="size-4 text-primary" />
                        Submission details
                    </DialogTitle>
                    <DialogDescription>Submission ID: {data.id}</DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-4 text-sm">
                    <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/30 p-3">
                        <div className="flex flex-col gap-0.5">
                            <span className="text-xs text-muted-foreground">Status</span>
                            <span className="font-medium capitalize">{data.status}</span>
                        </div>
                        <SubmissionStatusBadge status={data.status} />
                    </div>

                    {owner && (
                        <div className="flex flex-col gap-1.5">
                            <span className="text-xs font-medium text-muted-foreground">Submitted by</span>
                            <div className="flex items-center gap-3 rounded-lg border p-3">
                                <Avatar>
                                    <AvatarImage alt={owner.name} src={ownerAvatar} />
                                    <AvatarFallback>{owner.name[0]?.toUpperCase() ?? "O"}</AvatarFallback>
                                </Avatar>
                                <div className="flex min-w-0 flex-col">
                                    <span className="truncate font-medium">{owner.name}</span>
                                    <span className="truncate text-xs text-muted-foreground">ID: {owner.id}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    <Separator />

                    <div className="flex flex-col gap-2">
                        <span className="text-xs font-medium text-muted-foreground">Point of Interest</span>
                        <div className="rounded-lg border p-3">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-base font-semibold">{data.poi.name}</span>
                                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                    <span>{data.poi.visitCount} visits</span>
                                    <span className="flex items-center gap-1">
                                        <Headphones className="size-3" />
                                        {data.poi.listenCount} listens
                                    </span>
                                </div>
                            </div>
                            {poiDetail && (
                                <div className="mt-3 flex flex-col gap-2 border-t pt-3">
                                    {poiDetail.description && (
                                        <p className="text-xs text-muted-foreground">{poiDetail.description}</p>
                                    )}
                                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                                        <span>Menu: {poiDetail.menu?.name}</span>
                                        <span>·</span>
                                        <span>Geofence: {poiDetail.geofenceRadius}m</span>
                                        <span>·</span>
                                        <span>
                                            Coords: {poiDetail.location?.y}, {poiDetail.location?.x}
                                        </span>
                                    </div>
                                    {poiDetail.images && poiDetail.images.length > 0 && (
                                        <div className="mt-1 grid grid-cols-3 gap-2">
                                            {poiDetail.images.map(hash => (
                                                /* eslint-disable-next-line @next/next/no-img-element */
                                                <img
                                                    key={hash}
                                                    src={poiImageUrl(hash)}
                                                    alt={poiDetail.name}
                                                    className="h-20 w-full rounded-md border object-cover"
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col gap-1">
                        <span className="text-xs font-medium text-muted-foreground">Admin note</span>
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

type RequestPoiActivationDialogProps = {
    onClose: () => void;
    isPending: boolean;
    onSubmit: (poiId: string) => void;
};

export const RequestPoiActivationDialog = ({ onClose, isPending, onSubmit }: RequestPoiActivationDialogProps) => {
    const poisQuery = useOwnerPois({ limit: 100, offset: 0 });
    const eligiblePois = (poisQuery.data ?? []).filter(poi => !poi.isActive && !poi.activationRequest);
    const poiOptions = eligiblePois.map(poi => ({
        value: poi.id,
        label: `${poi.name} (${poi.menu?.name ?? "No menu"})`,
    }));
    const [selectedPoiId, setSelectedPoiId] = useState("");

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Request POI activation</DialogTitle>
                    <DialogDescription>
                        Select one of your inactive points of interest to submit for administrator review.
                    </DialogDescription>
                </DialogHeader>
                <FieldGroup>
                    <Field>
                        <FieldLabel htmlFor="form-request-poi-activation">Point of Interest</FieldLabel>
                        <Select
                            value={selectedPoiId}
                            onValueChange={value => setSelectedPoiId(value ?? "")}
                            items={poiOptions}
                        >
                            <SelectTrigger id="form-request-poi-activation" className="w-full">
                                <SelectValue placeholder="Choose a POI to activate" />
                            </SelectTrigger>
                            <SelectContent>
                                {poiOptions.map(option => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {eligiblePois.length === 0 && !poisQuery.isLoading && (
                            <span className="text-xs text-muted-foreground">
                                All of your POIs are already active or have a pending activation request.
                            </span>
                        )}
                    </Field>
                </FieldGroup>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button
                        onClick={() => selectedPoiId && onSubmit(selectedPoiId)}
                        disabled={!selectedPoiId || isPending}
                    >
                        {isPending ? <Spinner data-icon="inline-start" /> : <Send />}
                        Submit request
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
