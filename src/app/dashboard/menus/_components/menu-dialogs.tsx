"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
    CheckCircle2,
    Clock,
    Download,
    Globe,
    ImagePlus,
    MapPin,
    Plus,
    QrCode,
    Radio,
    Save,
    UtensilsCrossed,
    XCircle,
} from "lucide-react";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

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
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import {
    type CreateMenuInput,
    type MenuItem,
    type TranslationStatus,
    type UpdateMenuInput,
    useMenuById,
    useMenuRoomJoinedCount,
} from "@/hooks/use-menus";
import { formatDateTime, menuImageUrl } from "@/lib/utils";

export const menuSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, { message: "Menu name is required." })
        .max(120, { message: "Menu name must be at most 120 characters." }),
    address: z
        .string()
        .trim()
        .min(3, { message: "Address must be at least 3 characters." })
        .max(255, { message: "Address must be at most 255 characters." }),
    description: z
        .string()
        .trim()
        .min(5, { message: "Description must be at least 5 characters." })
        .max(2000, { message: "Description must be at most 2000 characters." }),
});

export type MenuFormValues = z.infer<typeof menuSchema>;

export const TranslationStatusBadge = ({ status }: { status?: TranslationStatus }) => {
    if (status === "completed") {
        return (
            <Badge
                variant="outline"
                className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
            >
                <CheckCircle2 />
                Completed
            </Badge>
        );
    }

    if (status === "processing") {
        return (
            <Badge variant="outline" className="border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400">
                <Spinner />
                Processing
            </Badge>
        );
    }

    if (status === "failed") {
        return (
            <Badge variant="destructive">
                <XCircle />
                Failed
            </Badge>
        );
    }

    return (
        <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <Clock />
            Waiting
        </Badge>
    );
};

type CreateMenuDialogProps = {
    onClose: () => void;
    isPending: boolean;
    onSubmit: (values: CreateMenuInput) => void;
};

export const CreateMenuDialog = ({ onClose, isPending, onSubmit }: CreateMenuDialogProps) => {
    const [imageFile, setImageFile] = useState<File | null>(null);
    const { control, handleSubmit } = useForm<MenuFormValues>({
        resolver: zodResolver(menuSchema),
        defaultValues: {
            name: "",
            address: "",
            description: "",
        },
    });

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Create menu</DialogTitle>
                    <DialogDescription>
                        Add a new menu or restaurant profile. Your description will automatically be translated for
                        visitors.
                    </DialogDescription>
                </DialogHeader>
                <form
                    id="form-create-menu"
                    onSubmit={handleSubmit(values => onSubmit({ ...values, image: imageFile }))}
                >
                    <FieldGroup>
                        <Controller
                            name="name"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-menu-name">Name</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-menu-name"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Banh Xeo Ba Hai"
                                        autoFocus
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="address"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-menu-address">Address</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-menu-address"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="123 Nguyen Tat Thanh, District 4"
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="description"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-menu-description">Description</FieldLabel>
                                    <Textarea
                                        {...field}
                                        id="form-create-menu-description"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="A traditional Vietnamese restaurant known for crispy banh xeo..."
                                        rows={4}
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Field>
                            <FieldLabel htmlFor="form-create-menu-image">Cover image (optional)</FieldLabel>
                            <Input
                                id="form-create-menu-image"
                                type="file"
                                accept="image/*"
                                onChange={event => setImageFile(event.target.files?.[0] ?? null)}
                            />
                            {imageFile && (
                                <span className="text-xs text-muted-foreground">
                                    Selected: {imageFile.name} ({Math.round(imageFile.size / 1024)} KB)
                                </span>
                            )}
                        </Field>
                    </FieldGroup>
                </form>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button form="form-create-menu" type="submit" disabled={isPending}>
                        {isPending ? <Spinner data-icon="inline-start" /> : <Plus />}
                        Create menu
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

type EditMenuDialogProps = {
    menu: MenuItem;
    onClose: () => void;
    isPending: boolean;
    onSubmit: (values: UpdateMenuInput) => void;
};

export const EditMenuDialog = ({ menu, onClose, isPending, onSubmit }: EditMenuDialogProps) => {
    const [imageFile, setImageFile] = useState<File | null>(null);
    const { control, handleSubmit } = useForm<MenuFormValues>({
        resolver: zodResolver(menuSchema),
        defaultValues: {
            name: menu.name,
            address: menu.address,
            description: menu.description ?? "",
        },
    });

    const existingImageUrl = typeof menu.image === "string" && menu.image ? menuImageUrl(menu.image) : undefined;

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Edit menu</DialogTitle>
                    <DialogDescription>Update the details or cover image for {menu.name}.</DialogDescription>
                </DialogHeader>
                <form
                    id="form-edit-menu"
                    onSubmit={handleSubmit(values =>
                        onSubmit({
                            id: menu.id,
                            ...values,
                            image: imageFile,
                        }),
                    )}
                >
                    <FieldGroup>
                        <Controller
                            name="name"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-edit-menu-name">Name</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-edit-menu-name"
                                        aria-invalid={fieldState.invalid}
                                        autoFocus
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="address"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-edit-menu-address">Address</FieldLabel>
                                    <Input {...field} id="form-edit-menu-address" aria-invalid={fieldState.invalid} />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="description"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-edit-menu-description">Description</FieldLabel>
                                    <Textarea
                                        {...field}
                                        id="form-edit-menu-description"
                                        aria-invalid={fieldState.invalid}
                                        rows={4}
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Field>
                            <FieldLabel htmlFor="form-edit-menu-image">Replace cover image (optional)</FieldLabel>
                            {existingImageUrl && !imageFile && (
                                <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-2">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={existingImageUrl}
                                        alt={menu.name}
                                        className="size-12 rounded-md object-cover"
                                    />
                                    <span className="truncate text-xs text-muted-foreground">Current cover image</span>
                                </div>
                            )}
                            <Input
                                id="form-edit-menu-image"
                                type="file"
                                accept="image/*"
                                onChange={event => setImageFile(event.target.files?.[0] ?? null)}
                            />
                            {imageFile && (
                                <span className=" flex items-center gap-1 text-xs text-muted-foreground">
                                    <ImagePlus className="size-3.5" />
                                    New file: {imageFile.name} ({Math.round(imageFile.size / 1024)} KB)
                                </span>
                            )}
                        </Field>
                    </FieldGroup>
                </form>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button form="form-edit-menu" type="submit" disabled={isPending}>
                        {isPending ? <Spinner data-icon="inline-start" /> : <Save />}
                        Save changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

type MenuDetailDialogProps = {
    menu: MenuItem;
    onClose: () => void;
};

export const MenuDetailDialog = ({ menu, onClose }: MenuDetailDialogProps) => {
    const detailQuery = useMenuById(menu.id);
    const { joinedCount } = useMenuRoomJoinedCount(menu.id);
    const data: MenuItem = detailQuery.data?.id ? detailQuery.data : menu;
    const coverUrl = typeof data.image === "string" && data.image ? menuImageUrl(data.image) : undefined;

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <UtensilsCrossed className="size-4 text-primary" />
                        {data.name}
                    </DialogTitle>
                    <DialogDescription>{data.address}</DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-4 text-sm">
                    {coverUrl && (
                        <div className="overflow-hidden rounded-lg border bg-muted/30">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={coverUrl} alt={data.name} className="h-44 w-full object-cover" />
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-lg border bg-muted/30 p-3">
                            <span className="text-xs text-muted-foreground">Total visits</span>
                            <div className="mt-1 text-base font-semibold">{data.visitCount}</div>
                        </div>
                        <div className="rounded-lg border bg-muted/30 p-3">
                            <span className="text-xs text-muted-foreground">Live room visitors</span>
                            <div className="mt-1 flex items-center gap-1.5 text-base font-semibold">
                                <Radio className="size-3.5 text-emerald-500" />
                                {joinedCount ?? 0}
                            </div>
                        </div>
                        <div className="rounded-lg border bg-muted/30 p-3">
                            <span className="text-xs text-muted-foreground">Translation</span>
                            <div className="mt-1">
                                <TranslationStatusBadge status={data.translateStatus} />
                            </div>
                        </div>
                        <div className="rounded-lg border bg-muted/30 p-3">
                            <span className="text-xs text-muted-foreground">Updated</span>
                            <div className="mt-1 text-xs font-medium">
                                {formatDateTime(data.updatedAt ?? data.createdAt)}
                            </div>
                        </div>
                    </div>

                    {data.description && (
                        <div className="flex flex-col gap-1">
                            <span className="text-xs font-medium text-muted-foreground">Description</span>
                            <p className="rounded-lg border bg-muted/20 p-3 leading-relaxed">{data.description}</p>
                        </div>
                    )}

                    <Separator />

                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <Globe className="size-3.5" />
                            Localizations ({detailQuery.data?.localizations?.length ?? 0})
                        </div>
                        {detailQuery.isLoading ? (
                            <Skeleton className="h-20 w-full rounded-lg" />
                        ) : !detailQuery.data?.localizations || detailQuery.data.localizations.length === 0 ? (
                            <div className="rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground">
                                No localized versions available yet.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-2">
                                {detailQuery.data.localizations.map((loc, index) => (
                                    <div key={loc.language ?? index} className="rounded-lg border p-3">
                                        <div className="mb-1 flex items-center justify-between">
                                            <Badge variant="secondary" className="uppercase">
                                                {String(loc.language ?? `Lang #${index + 1}`)}
                                            </Badge>
                                            {typeof loc.name === "string" && (
                                                <span className="font-medium">{loc.name}</span>
                                            )}
                                        </div>
                                        {typeof loc.description === "string" && (
                                            <p className="text-xs text-muted-foreground">{loc.description}</p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <Separator />

                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <MapPin className="size-3.5" />
                            Linked POIs ({detailQuery.data?.pois?.length ?? 0})
                        </div>
                        {detailQuery.isLoading ? (
                            <Skeleton className="h-16 w-full rounded-lg" />
                        ) : !detailQuery.data?.pois || detailQuery.data.pois.length === 0 ? (
                            <div className="rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground">
                                No points of interest are linked to this menu yet.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {detailQuery.data.pois.map(poi => (
                                    <div
                                        key={poi.id}
                                        className="flex items-center justify-between rounded-lg border p-3"
                                    >
                                        <span className="truncate font-medium">{poi.name}</span>
                                        <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                                            <span>{poi.visitCount} visits</span>
                                            <span>·</span>
                                            <span>{poi.listenCount} listens</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const QR_EXPORT_SIZE = 1024;
const QR_EXPORT_BORDER = 128;

type MenuQrDialogProps = {
    menu: MenuItem;
    onClose: () => void;
};

export const MenuQrDialog = ({ menu, onClose }: MenuQrDialogProps) => {
    const exportCanvasRef = useRef<HTMLCanvasElement>(null);
    const qrValue = `${process.env.NEXT_PUBLIC_APP_URL}?menuId=${menu.id}`;

    const handleSave = () => {
        const qrCanvas = exportCanvasRef.current;
        if (!qrCanvas) return;

        const canvas = document.createElement("canvas");
        canvas.width = QR_EXPORT_SIZE + QR_EXPORT_BORDER * 2;
        canvas.height = QR_EXPORT_SIZE + QR_EXPORT_BORDER * 2;

        const context = canvas.getContext("2d");
        if (!context) return;

        // Thick white border around the QR code so it scans reliably on any background.
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.imageSmoothingEnabled = false;
        context.drawImage(qrCanvas, QR_EXPORT_BORDER, QR_EXPORT_BORDER, QR_EXPORT_SIZE, QR_EXPORT_SIZE);

        const safeName =
            menu.name
                .trim()
                .replace(/[^\w-]+/g, "-")
                .replace(/^-+|-+$/g, "") || "menu";
        const link = document.createElement("a");
        link.href = canvas.toDataURL("image/png");
        link.download = `${safeName}-qr.png`;
        link.click();
    };

    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <QrCode className="size-4 text-primary" />
                        Menu QR code
                    </DialogTitle>
                    <DialogDescription>Visitors can scan this code to open {menu.name}.</DialogDescription>
                </DialogHeader>

                <div className="flex flex-col items-center gap-3">
                    <div className="rounded-lg border bg-white p-6">
                        <QRCodeSVG value={qrValue} size={224} level="M" bgColor="#ffffff" fgColor="#000000" />
                    </div>
                    <span className="max-w-full text-center text-xs break-all text-muted-foreground">{qrValue}</span>
                    {/* High-resolution canvas used only for exporting the image. */}
                    <QRCodeCanvas
                        ref={exportCanvasRef}
                        value={qrValue}
                        size={QR_EXPORT_SIZE}
                        level="M"
                        bgColor="#ffffff"
                        fgColor="#000000"
                        className="hidden"
                    />
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Close
                    </Button>
                    <Button onClick={handleSave}>
                        <Download />
                        Save as image
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
