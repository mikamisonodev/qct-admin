import type { Metadata, NextPage } from "next";

import LoginForm from "@/components/login-form";

export const metadata: Metadata = { title: "Add account" };

const Page: NextPage = () => {
    return <LoginForm mode="add-account" />;
};

export default Page;
