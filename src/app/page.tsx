"use client";

import type { NextPage } from "next";
import { redirect } from "next/navigation";

import authClient from "@/lib/auth";

const Page: NextPage = () => {
    const session = authClient.useSession();

    if (!session.data) {
        return redirect("/auth/login");
    }

    return <></>;
};

export default Page;
