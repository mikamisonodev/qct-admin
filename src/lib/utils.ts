export const avatarUrl = (userId: string, hash: string) => {
    return `${process.env.NEXT_PUBLIC_STATIC_URL}/user/${userId}/avatar/${hash}`;
};

export { cn } from "cn";
