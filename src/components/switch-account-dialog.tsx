"use client";

import { Check, TriangleAlert, UserRoundPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";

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
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { roleLabels } from "@/configs/roles";
import {
    type DeviceSession,
    useDeviceSessions,
    useRevokeDeviceSession,
    useSwitchAccount,
} from "@/hooks/use-device-sessions";
import authClient from "@/lib/auth-client";
import { avatarUrl, cn } from "@/lib/utils";

type SwitchAccountDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

type AccountRowProps = {
    account: DeviceSession;
    isActive: boolean;
    isSwitching: boolean;
    isRemoving: boolean;
    onSwitch: (sessionToken: string) => void;
    onRemove: (sessionToken: string) => void;
};

const AccountRow = ({ account, isActive, isSwitching, isRemoving, onSwitch, onRemove }: AccountRowProps) => {
    const image = account.user.image ? avatarUrl(account.user.id, account.user.image) : undefined;
    const initial = account.user.name?.[0]?.toUpperCase() ?? "?";

    return (
        <div className={cn("flex items-center gap-1 rounded-lg p-1", !isActive && "transition-colors hover:bg-muted")}>
            <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-3 rounded-md p-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default"
                onClick={() => onSwitch(account.session.token)}
                disabled={isActive || isSwitching || isRemoving}
            >
                <Avatar className="size-9">
                    <AvatarImage alt={account.user.name} src={image} />
                    <AvatarFallback>{initial}</AvatarFallback>
                </Avatar>
                <div className="grid min-w-0 flex-1 leading-tight">
                    <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium">
                        <span className="truncate">{account.user.name}</span>
                        <Badge variant="outline">{account.user.role ? roleLabels[account.user.role] : "User"}</Badge>
                        {isActive && <Badge variant="secondary">Current</Badge>}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">{account.user.email}</span>
                </div>
                {isSwitching ? (
                    <Spinner />
                ) : isActive ? (
                    <Check className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                ) : null}
            </button>
            {!isActive && (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${account.user.name} from this device`}
                    title="Remove from this device"
                    onClick={() => onRemove(account.session.token)}
                    disabled={isRemoving || isSwitching}
                >
                    {isRemoving ? <Spinner /> : <X />}
                </Button>
            )}
        </div>
    );
};

/**
 * Lists the accounts signed in on this device and lets the user switch between
 * them or sign in to another one without losing the current session.
 */
const SwitchAccountDialog = ({ open, onOpenChange }: SwitchAccountDialogProps) => {
    const router = useRouter();
    const { data: session } = authClient.useSession();
    const deviceSessions = useDeviceSessions(open);
    const switchAccount = useSwitchAccount();
    const revokeDeviceSession = useRevokeDeviceSession();

    const accounts = deviceSessions.data ?? [];

    const handleSwitch = (sessionToken: string) => {
        switchAccount.mutate(sessionToken, {
            onSuccess: () => onOpenChange(false),
        });
    };

    const handleRemove = (sessionToken: string) => {
        revokeDeviceSession.mutate(sessionToken);
    };

    const handleAddAccount = () => {
        onOpenChange(false);
        router.push("/auth/add-account");
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Switch account</DialogTitle>
                    <DialogDescription>
                        Choose an account to continue. You can stay signed in to several accounts on this device.
                    </DialogDescription>
                </DialogHeader>

                {deviceSessions.isPending ? (
                    <div className="flex flex-col gap-2">
                        {Array.from({ length: 2 }).map((_, index) => (
                            <div key={index} className="flex items-center gap-3 p-2">
                                <Skeleton className="size-9 rounded-full" />
                                <div className="flex flex-1 flex-col gap-1.5">
                                    <Skeleton className="h-3 w-24" />
                                    <Skeleton className="h-3 w-40" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : deviceSessions.isError ? (
                    <Empty className="border">
                        <EmptyHeader>
                            <EmptyMedia variant="icon">
                                <TriangleAlert />
                            </EmptyMedia>
                            <EmptyTitle>Could not load accounts</EmptyTitle>
                            <EmptyDescription>{deviceSessions.error.message}</EmptyDescription>
                        </EmptyHeader>
                        <EmptyContent>
                            <Button variant="outline" size="sm" onClick={() => deviceSessions.refetch()}>
                                Try again
                            </Button>
                        </EmptyContent>
                    </Empty>
                ) : (
                    <div className="flex flex-col gap-1">
                        {accounts.map(account => (
                            <AccountRow
                                key={account.user.id}
                                account={account}
                                isActive={account.user.id === session?.user.id}
                                isSwitching={
                                    switchAccount.isPending && switchAccount.variables === account.session.token
                                }
                                isRemoving={
                                    revokeDeviceSession.isPending &&
                                    revokeDeviceSession.variables === account.session.token
                                }
                                onSwitch={handleSwitch}
                                onRemove={handleRemove}
                            />
                        ))}
                    </div>
                )}

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button type="button" onClick={handleAddAccount}>
                        <UserRoundPlus />
                        Add account
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default SwitchAccountDialog;
