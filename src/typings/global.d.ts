declare module "bun" {
    interface Env {
        readonly NEXT_PUBLIC_API_BASE_URL: string;
        readonly NEXT_PUBLIC_STATIC_URL: string;
        readonly NEXT_PUBLIC_APP_URL: string;
        readonly API_HOST: string;
        readonly GIT_HASH: string;
    }
}
