import { useRouter } from "next/navigation";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import authClient from "@/lib/auth-client";

const LogoutAlert = ({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) => {
    const router = useRouter();

    const handleLogout = async () => {
        await authClient.signOut({ callbackURL: "/auth/login" });

        router.push("/auth/login");
    };

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will sign you out of every account on this device and you
                            will need to log in again to continue using it.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleLogout}>Logout</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialogContent>
        </AlertDialog>
    );
};

export default LogoutAlert;
