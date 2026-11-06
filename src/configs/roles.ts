export const roleOptions = [
    { value: "admin", label: "Admin" },
    { value: "poiOwner", label: "POI Owner" },
    { value: "user", label: "User" },
] as const;

export const roleLabels: Record<string, string> = Object.fromEntries(
    roleOptions.map(option => [option.value, option.label]),
);

export type UserRole = (typeof roleOptions)[number]["value"];
