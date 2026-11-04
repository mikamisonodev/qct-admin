import type { NextPage } from "next";
import { redirect } from "next/navigation";

const Page: NextPage = () => {
    return redirect("/auth/login");
};

export default Page;
