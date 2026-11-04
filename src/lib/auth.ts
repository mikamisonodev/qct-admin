import { adminClient, multiSessionClient } from "better-auth/client/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements, userAc } from "better-auth/plugins/admin/access";
import { createAuthClient } from "better-auth/react";

export const ac = createAccessControl(defaultStatements);

export const user = ac.newRole(userAc.statements);
export const poiOwner = ac.newRole(userAc.statements);
export const admin = ac.newRole(adminAc.statements);

const authClient = createAuthClient({
    plugins: [adminClient({ ac, roles: { admin, user, poiOwner } }), multiSessionClient()],
    baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
    basePath: "/auth",
});

export default authClient;
