"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
    CheckCircle2,
    Clock,
    Globe,
    Headphones,
    ImagePlus,
    MapPin,
    Plus,
    Save,
    Send,
    Trash2,
    UtensilsCrossed,
} from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { TranslationStatusBadge } from "@/app/dashboard/menus/_components/menu-dialogs";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useOwnerMenus } from "@/hooks/use-menus";
import { type CreatePoiInput, type PoiItem, type UpdatePoiInput, useOwnerPoiById } from "@/hooks/use-pois";
import { cn, formatDateTime, poiAudioUrl, poiImageUrl } from "@/lib/utils";

export const poiSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, { message: "POI name is required." })
        .max(120, { message: "POI name must be at most 120 characters." }),
    description: z
        .string()
        .trim()
        .min(5, { message: "Description must be at least 5 characters." })
        .max(2000, { message: "Description must be at most 2000 characters." }),
    menuId: z.string().min(1, { message: "Please select a menu." }),
    latitude: z.number({ message: "Enter a valid latitude." }).min(-90).max(90),
    longitude: z.number({ message: "Enter a valid longitude." }).min(-180).max(180),
    geofenceRadius: z.number({ message: "Enter a valid radius." }).min(1).max(5000),
    audioPriority: z.number({ message: "Enter a valid priority." }).min(0).max(100),
});

export type PoiFormValues = z.infer<typeof poiSchema>;

const languageLabels: Record<string, string> = {
    vi: "Vietnamese (VI)",
    en: "English (EN)",
    ja: "Japanese (JA)",
    ko: "Korean (KO)",
    "zh-CN": "Chinese (ZH-CN)",
};

export const PoiActiveBadge = ({
    isActive,
    activationRequest,
}: {
    isActive?: boolean;
    activationRequest?: boolean;
}) => {
    if (isActive) {
        return (
            <Badge
                variant="outline"
                className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
            >
                <CheckCircle2 />
                Active
            </Badge>
        );
    }

    if (activationRequest) {
        return (
            <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400">
                <Clock />
                Pending review
            </Badge>
        );
    }

    return <Badge variant="secondary">Inactive</Badge>;
};

type CreatePoiDialogProps = {
    onClose: () => void;
    isPending: boolean;
    onSubmit: (values: CreatePoiInput) => void;
};

export const CreatePoiDialog = ({ onClose, isPending, onSubmit }: CreatePoiDialogProps) => {
    const [images, setImages] = useState<File[]>([]);
    const menusQuery = useOwnerMenus({ limit: 100, offset: 0 });
    const menuOptions = (menusQuery.data ?? []).map(menu => ({
        value: menu.id,
        label: `${menu.name} (${menu.address})`,
    }));

    const { control, handleSubmit } = useForm<PoiFormValues>({
        resolver: zodResolver(poiSchema),
        defaultValues: {
            name: "",
            description: "",
            menuId: "",
            latitude: 10.76,
            longitude: 106.7,
            geofenceRadius: 30,
            audioPriority: 0,
        },
    });

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Create point of interest</DialogTitle>
                    <DialogDescription>
                        Add a new point of interest, link it to one of your menus, and configure its geofence and audio
                        priority.
                    </DialogDescription>
                </DialogHeader>
                <form id="form-create-poi" onSubmit={handleSubmit(values => onSubmit({ ...values, images }))}>
                    <FieldGroup>
                        <Controller
                            name="name"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-poi-name">Name</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-poi-name"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Ben Nghe Wharf"
                                        autoFocus
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="menuId"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-poi-menu">Menu</FieldLabel>
                                    <Select
                                        name={field.name}
                                        value={field.value}
                                        onValueChange={value => field.onChange(value ?? "")}
                                        items={menuOptions}
                                    >
                                        <SelectTrigger id="form-create-poi-menu" className="w-full">
                                            <SelectValue placeholder="Select one of your menus" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {menuOptions.map(option => (
                                                <SelectItem key={option.value} value={option.value}>
                                                    {option.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {menuOptions.length === 0 && !menusQuery.isLoading && (
                                        <span className="text-xs text-muted-foreground">
                                            No menus found. Please create a menu in My Menus first.
                                        </span>
                                    )}
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="description"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-poi-description">
                                        Description (for audio guide & translation)
                                    </FieldLabel>
                                    <Textarea
                                        {...field}
                                        id="form-create-poi-description"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="A local cultural and culinary attraction in District 4..."
                                        rows={4}
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Controller
                                name="latitude"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="form-create-poi-lat">Latitude</FieldLabel>
                                        <Input
                                            id="form-create-poi-lat"
                                            type="number"
                                            step="any"
                                            aria-invalid={fieldState.invalid}
                                            value={field.value}
                                            onChange={event => field.onChange(Number(event.target.value))}
                                        />
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                    </Field>
                                )}
                            />
                            <Controller
                                name="longitude"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="form-create-poi-lng">Longitude</FieldLabel>
                                        <Input
                                            id="form-create-poi-lng"
                                            type="number"
                                            step="any"
                                            aria-invalid={fieldState.invalid}
                                            value={field.value}
                                            onChange={event => field.onChange(Number(event.target.value))}
                                        />
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                    </Field>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Controller
                                name="geofenceRadius"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="form-create-poi-radius">
                                            Geofence radius (meters)
                                        </FieldLabel>
                                        <Input
                                            id="form-create-poi-radius"
                                            type="number"
                                            aria-invalid={fieldState.invalid}
                                            value={field.value}
                                            onChange={event => field.onChange(Number(event.target.value))}
                                        />
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                    </Field>
                                )}
                            />
                            <Controller
                                name="audioPriority"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="form-create-poi-priority">Audio priority</FieldLabel>
                                        <Input
                                            id="form-create-poi-priority"
                                            type="number"
                                            aria-invalid={fieldState.invalid}
                                            value={field.value}
                                            onChange={event => field.onChange(Number(event.target.value))}
                                        />
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                    </Field>
                                )}
                            />
                        </div>
                        <Field>
                            <FieldLabel htmlFor="form-create-poi-images">Images (optional, multiple)</FieldLabel>
                            <Input
                                id="form-create-poi-images"
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={event => setImages(Array.from(event.target.files ?? []))}
                            />
                            {images.length > 0 && (
                                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <ImagePlus className="size-3.5" />
                                    {images.length} image(s) selected
                                </span>
                            )}
                        </Field>
                    </FieldGroup>
                </form>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button form="form-create-poi" type="submit" disabled={isPending}>
                        {isPending ? <Spinner data-icon="inline-start" /> : <Plus />}
                        Create POI
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

type EditPoiDialogProps = {
    poi: PoiItem;
    onClose: () => void;
    isPending: boolean;
    onSubmit: (values: UpdatePoiInput) => void;
};

export const EditPoiDialog = ({ poi, onClose, isPending, onSubmit }: EditPoiDialogProps) => {
    const [newImages, setNewImages] = useState<File[]>([]);
    const [removeImages, setRemoveImages] = useState<string[]>([]);
    const menusQuery = useOwnerMenus({ limit: 100, offset: 0 });
    const menuOptions = (menusQuery.data ?? []).map(menu => ({
        value: menu.id,
        label: `${menu.name} (${menu.address})`,
    }));

    const { control, handleSubmit } = useForm<PoiFormValues>({
        resolver: zodResolver(poiSchema),
        defaultValues: {
            name: poi.name,
            description: poi.description ?? "",
            menuId: poi.menu?.id ?? "",
            latitude: poi.location?.y ?? 10.76,
            longitude: poi.location?.x ?? 106.7,
            geofenceRadius: poi.geofenceRadius ?? 30,
            audioPriority: poi.audioPriority ?? 0,
        },
    });

    const toggleRemoveImage = (hash: string) => {
        setRemoveImages(prev => (prev.includes(hash) ? prev.filter(item => item !== hash) : [...prev, hash]));
    };

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Edit point of interest</DialogTitle>
                    <DialogDescription>Update details, coordinates, and images for {poi.name}.</DialogDescription>
                </DialogHeader>
                <form
                    id="form-edit-poi"
                    onSubmit={handleSubmit(values =>
                        onSubmit({
                            id: poi.id,
                            ...values,
                            removeImages: removeImages.length > 0 ? removeImages : undefined,
                            images: newImages.length > 0 ? newImages : undefined,
                        }),
                    )}
                >
                    <FieldGroup>
                        <Controller
                            name="name"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-edit-poi-name">Name</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-edit-poi-name"
                                        aria-invalid={fieldState.invalid}
                                        autoFocus
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="menuId"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-edit-poi-menu">Menu</FieldLabel>
                                    <Select
                                        name={field.name}
                                        value={field.value}
                                        onValueChange={value => field.onChange(value ?? "")}
                                        items={menuOptions}
                                    >
                                        <SelectTrigger id="form-edit-poi-menu" className="w-full">
                                            <SelectValue placeholder="Select a menu" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {menuOptions.map(option => (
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
                        <Controller
                            name="description"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-edit-poi-description">Description</FieldLabel>
                                    <Textarea
                                        {...field}
                                        id="form-edit-poi-description"
                                        aria-invalid={fieldState.invalid}
                                        rows={4}
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Controller
                                name="latitude"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="form-edit-poi-lat">Latitude</FieldLabel>
                                        <Input
                                            id="form-edit-poi-lat"
                                            type="number"
                                            step="any"
                                            aria-invalid={fieldState.invalid}
                                            value={field.value}
                                            onChange={event => field.onChange(Number(event.target.value))}
                                        />
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                    </Field>
                                )}
                            />
                            <Controller
                                name="longitude"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="form-edit-poi-lng">Longitude</FieldLabel>
                                        <Input
                                            id="form-edit-poi-lng"
                                            type="number"
                                            step="any"
                                            aria-invalid={fieldState.invalid}
                                            value={field.value}
                                            onChange={event => field.onChange(Number(event.target.value))}
                                        />
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                    </Field>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Controller
                                name="geofenceRadius"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="form-edit-poi-radius">Geofence radius (meters)</FieldLabel>
                                        <Input
                                            id="form-edit-poi-radius"
                                            type="number"
                                            aria-invalid={fieldState.invalid}
                                            value={field.value}
                                            onChange={event => field.onChange(Number(event.target.value))}
                                        />
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                    </Field>
                                )}
                            />
                            <Controller
                                name="audioPriority"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="form-edit-poi-priority">Audio priority</FieldLabel>
                                        <Input
                                            id="form-edit-poi-priority"
                                            type="number"
                                            aria-invalid={fieldState.invalid}
                                            value={field.value}
                                            onChange={event => field.onChange(Number(event.target.value))}
                                        />
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                    </Field>
                                )}
                            />
                        </div>

                        {poi.images && poi.images.length > 0 && (
                            <Field>
                                <FieldLabel>Existing images (click to mark for removal)</FieldLabel>
                                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                    {poi.images.map(hash => {
                                        const isMarked = removeImages.includes(hash);

                                        return (
                                            <button
                                                key={hash}
                                                type="button"
                                                onClick={() => toggleRemoveImage(hash)}
                                                className={cn(
                                                    "group relative overflow-hidden rounded-lg border text-left transition-all",
                                                    isMarked && "opacity-50 ring-2 ring-destructive",
                                                )}
                                            >
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={poiImageUrl(hash)}
                                                    alt={poi.name}
                                                    className="h-20 w-full object-cover"
                                                />
                                                <div className="flex items-center justify-between bg-background/90 px-1.5 py-1 text-[10px]">
                                                    <span className="truncate">{isMarked ? "Remove" : "Keep"}</span>
                                                    <Trash2 className="size-3 text-destructive" />
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </Field>
                        )}

                        <Field>
                            <FieldLabel htmlFor="form-edit-poi-images">Upload additional images</FieldLabel>
                            <Input
                                id="form-edit-poi-images"
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={event => setNewImages(Array.from(event.target.files ?? []))}
                            />
                            {newImages.length > 0 && (
                                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <ImagePlus className="size-3.5" />
                                    {newImages.length} new image(s) to upload
                                </span>
                            )}
                        </Field>
                    </FieldGroup>
                </form>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button form="form-edit-poi" type="submit" disabled={isPending}>
                        {isPending ? <Spinner data-icon="inline-start" /> : <Save />}
                        Save changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

type PoiDetailDialogProps = {
    poi: PoiItem;
    onClose: () => void;
    onRequestActivation?: (poi: PoiItem) => void;
    isRequestingActivation?: boolean;
};

export const PoiDetailDialog = ({
    poi,
    onClose,
    onRequestActivation,
    isRequestingActivation,
}: PoiDetailDialogProps) => {
    const detailQuery = useOwnerPoiById(poi.id);
    const data = detailQuery.data ?? poi;
    const canRequestActivation = !data.isActive && !data.activationRequest && Boolean(onRequestActivation);

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <MapPin className="size-4 text-primary" />
                        {data.name}
                    </DialogTitle>
                    <DialogDescription>
                        Menu: {data.menu?.name} — {data.menu?.address}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-4 text-sm">
                    {data.images && data.images.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {data.images.map((hash, i) => (
                                <div key={i} className="overflow-hidden rounded-lg border bg-muted/30">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={poiImageUrl(hash)} alt={data.name} className="h-28 w-full object-cover" />
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-lg border bg-muted/30 p-3">
                            <span className="text-xs text-muted-foreground">Status</span>
                            <div className="mt-1">
                                <PoiActiveBadge isActive={data.isActive} activationRequest={data.activationRequest} />
                            </div>
                        </div>
                        <div className="rounded-lg border bg-muted/30 p-3">
                            <span className="text-xs text-muted-foreground">Audio guide</span>
                            <div className="mt-1">
                                <TranslationStatusBadge status={data.audioStatus} />
                            </div>
                        </div>
                        <div className="rounded-lg border bg-muted/30 p-3">
                            <span className="text-xs text-muted-foreground">Geofence & priority</span>
                            <div className="mt-1 font-medium">
                                {data.geofenceRadius}m · P{data.audioPriority}
                            </div>
                        </div>
                        <div className="rounded-lg border bg-muted/30 p-3">
                            <span className="text-xs text-muted-foreground">Total visits</span>
                            <div className="mt-1 text-base font-semibold">{data.visitCount}</div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-3">
                        <div>
                            <span className="text-xs text-muted-foreground">Coordinates (Lat, Lng)</span>
                            <div className="font-mono text-xs font-medium">
                                {data.location?.y}, {data.location?.x}
                            </div>
                        </div>
                        <div>
                            <span className="text-xs text-muted-foreground">Linked menu</span>
                            <div className="flex items-center gap-1 font-medium">
                                <UtensilsCrossed className="size-3.5 text-muted-foreground" />
                                <span className="truncate">{data.menu?.name}</span>
                            </div>
                        </div>
                        <div>
                            <span className="text-xs text-muted-foreground">Last updated</span>
                            <div className="text-xs">{formatDateTime(data.updatedAt ?? data.createdAt)}</div>
                        </div>
                    </div>

                    {data.description && (
                        <div className="flex flex-col gap-1">
                            <span className="text-xs font-medium text-muted-foreground">Original description</span>
                            <p className="rounded-lg border bg-muted/20 p-3 leading-relaxed">{data.description}</p>
                        </div>
                    )}

                    <Separator />

                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <Globe className="size-3.5" />
                            Localized Audio Guides ({detailQuery.data?.localizations?.length ?? 0})
                        </div>
                        {detailQuery.isLoading ? (
                            <Skeleton className="h-24 w-full rounded-lg" />
                        ) : !detailQuery.data?.localizations || detailQuery.data.localizations.length === 0 ? (
                            <div className="rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground">
                                {data.isActive
                                    ? "No localizations generated yet."
                                    : "Full localization and audio playback details become publicly available once the POI is active or finished processing."}
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2">
                                {detailQuery.data.localizations.map(loc => {
                                    const audioSrc =
                                        loc.audioPath || data.audioStatus === "completed"
                                            ? poiAudioUrl(data.id, loc.language)
                                            : undefined;

                                    return (
                                        <div key={loc.language} className="flex flex-col gap-2 rounded-lg border p-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <Badge variant="secondary">
                                                    {languageLabels[loc.language] ?? loc.language}
                                                </Badge>
                                                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                                    <span>{loc.visitCount} visits</span>
                                                    <span className="flex items-center gap-1">
                                                        <Headphones className="size-3" />
                                                        {loc.listenCount} listens
                                                    </span>
                                                </div>
                                            </div>
                                            <p className="text-xs leading-relaxed text-muted-foreground">
                                                {loc.description}
                                            </p>
                                            {audioSrc && (
                                                <audio controls className="h-8 w-full" preload="none" src={audioSrc}>
                                                    Your browser does not support audio playback.
                                                </audio>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    {canRequestActivation && (
                        <Button onClick={() => onRequestActivation?.(data)} disabled={isRequestingActivation}>
                            {isRequestingActivation ? <Spinner data-icon="inline-start" /> : <Send />}
                            Request activation
                        </Button>
                    )}
                    <Button variant="outline" onClick={onClose}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
