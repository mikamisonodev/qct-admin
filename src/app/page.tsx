import type { NextPage } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { siteConfig } from "@/configs/site";
import authClient from "@/lib/auth-client";

const Page: NextPage = async () => {
    const session = await authClient.getSession({
        fetchOptions: { headers: await headers() },
    });

    if (!session.data) {
        return redirect("/auth/login");
    }

    switch (session.data.user.role) {
        case "admin":
            return redirect("/admin");
        case "poiOwner":
            return redirect("/owner");
        default:
            return redirect(siteConfig.userSite);
    }
};

export default Page;
