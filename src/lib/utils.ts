import axios from "axios";

export const avatarUrl = (userId: string, hash: string) => {
    return `${process.env.NEXT_PUBLIC_STATIC_URL}/user/${userId}/avatar/${hash}`;
};

export const poiImageUrl = (hash: string) => {
    return `${process.env.NEXT_PUBLIC_STATIC_URL}/poi/${hash}`;
};

export const poiAudioUrl = (poiId: string, language: string) => {
    return `${process.env.NEXT_PUBLIC_STATIC_URL}/poi/${poiId}/audio/${language}.mp3`;
};

export const menuImageUrl = (hash: string) => {
    return `${process.env.NEXT_PUBLIC_STATIC_URL}/menu/${hash}`;
};

export const formatDate = (value?: Date | string | null) => {
    if (!value) {
        return "—";
    }

    const date = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(date);
};

export const formatDateTime = (value?: Date | string | null) => {
    if (!value) {
        return "—";
    }

    const date = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(date);
};

export const getErrorMessage = (error: unknown, fallback = "Something went wrong. Please try again.") => {
    if (axios.isAxiosError(error)) {
        const responseData = error.response?.data as { message?: string | string[]; error?: string } | undefined;

        if (Array.isArray(responseData?.message)) {
            return responseData.message.join(", ");
        }

        if (typeof responseData?.message === "string" && responseData.message.trim()) {
            return responseData.message;
        }

        if (typeof responseData?.error === "string" && responseData.error.trim()) {
            return responseData.error;
        }

        if (error.message) {
            return error.message;
        }
    }

    if (error instanceof Error && error.message) {
        return error.message;
    }

    return fallback;
};

export { cn } from "cn";
