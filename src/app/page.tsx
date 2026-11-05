import type { NextPage } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import authClient from "@/lib/auth-client";

const Page: NextPage = async () => {
    const session = await authClient.getSession({
        fetchOptions: { headers: await headers() },
    });

    if (!session.data) {
        redirect("/auth/login");
    }

    return <h1>Welcome {session.data.user.name}</h1>;
};

export default Page;
