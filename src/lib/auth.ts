import { betterAuth } from "better-auth/minimal";

const auth = betterAuth({
    baseURL: `http://${process.env.API_HOST}`,
    basePath: "/auth",
});

export default auth;
