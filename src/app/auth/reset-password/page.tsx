import type { NextPage } from "next";
import { Suspense } from "react";

import ResetPasswordForm from "@/components/reset-password-form";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

const Page: NextPage = () => {
    return (
        <Suspense
            fallback={
                <Card className="w-full max-w-sm flex items-center justify-center">
                    <Spinner />
                </Card>
            }
        >
            <ResetPasswordForm />
        </Suspense>
    );
};

export default Page;
