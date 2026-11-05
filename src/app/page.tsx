import type { NextPage } from "next";
import { redirect } from "next/navigation";

const Page: NextPage = async () => {
    return redirect("/dashboard");
};

export default Page;
