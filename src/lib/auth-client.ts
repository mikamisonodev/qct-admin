import { adminClient, multiSessionClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import { ac, admin, poiOwner, user } from "./permissions";

const authClient = createAuthClient({
    plugins: [adminClient({ ac, roles: { admin, user, poiOwner } }), multiSessionClient()],
    baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
    basePath: "/auth",
});

export default authClient;
