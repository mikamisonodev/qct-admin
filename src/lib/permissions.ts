import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements, userAc } from "better-auth/plugins/admin/access";

export const ac = createAccessControl(defaultStatements);

export const user = ac.newRole(userAc.statements);
export const poiOwner = ac.newRole(userAc.statements);
export const admin = ac.newRole(adminAc.statements);
