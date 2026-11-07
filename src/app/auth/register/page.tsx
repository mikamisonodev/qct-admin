"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserRoundPlus } from "lucide-react";
import type { NextPage } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import authClient from "@/lib/auth-client";

const registerSchema = z
    .object({
        name: z.string().trim().min(1, { message: "Name is required." }),
        email: z.email({ message: "Please enter a valid email address." }),
        password: z
            .string()
            .min(8, { message: "Password must be at least 8 characters long." })
            .max(128, { message: "Password must be at most 128 characters long." }),
        confirmPassword: z.string().min(1, { message: "Please confirm your password." }),
    })
    .refine(data => data.password === data.confirmPassword, {
        message: "Passwords do not match.",
        path: ["confirmPassword"],
    });

type RegisterValues = z.infer<typeof registerSchema>;

const Page: NextPage = () => {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const {
        control,
        handleSubmit,
        setError,
        formState: { errors },
    } = useForm<RegisterValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            name: "",
            email: "",
            password: "",
            confirmPassword: "",
        },
    });

    const onSubmit = async (data: RegisterValues) => {
        setIsSubmitting(true);

        try {
            const { error } = await authClient.signUp.email({
                name: data.name,
                email: data.email,
                password: data.password,
            });

            if (error) {
                return setError("root", { message: error.message ?? "Failed to create account." });
            }

            router.replace("/dashboard");
        } catch {
            return setError("root", { message: "An unexpected error occurred. Please try again." });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card className="w-full max-w-sm shadow-lg">
            <CardHeader>
                <CardTitle>Create an account</CardTitle>
                <CardDescription>Enter your details below to register a new account</CardDescription>
            </CardHeader>
            <CardContent>
                <form id="form-register" onSubmit={handleSubmit(onSubmit)}>
                    <FieldGroup>
                        <Controller
                            name="name"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-register-name">Name</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-register-name"
                                        placeholder="Jane Doe"
                                        aria-invalid={fieldState.invalid}
                                        autoComplete="name"
                                        autoFocus
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="email"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-register-email">Email</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-register-email"
                                        placeholder="your-email@example.com"
                                        aria-invalid={fieldState.invalid}
                                        autoComplete="email"
                                        type="email"
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="password"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-register-password">Password</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-register-password"
                                        placeholder="At least 8 characters"
                                        aria-invalid={fieldState.invalid}
                                        autoComplete="new-password"
                                        type="password"
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="confirmPassword"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-register-confirm-password">Confirm password</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-register-confirm-password"
                                        placeholder="Re-enter your password"
                                        aria-invalid={fieldState.invalid}
                                        autoComplete="new-password"
                                        type="password"
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        {errors.root && <FieldError errors={[errors.root]} />}
                    </FieldGroup>
                </form>
            </CardContent>
            <CardFooter className="flex-col gap-3">
                <Button form="form-register" size="lg" className="w-full" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                        <>
                            <Spinner data-icon="inline-start" />
                            Creating account...
                        </>
                    ) : (
                        <>
                            <UserRoundPlus />
                            Register
                        </>
                    )}
                </Button>
                <div className="text-center text-sm text-muted-foreground">
                    Already have an account?{" "}
                    <Link className="text-foreground underline" href="/auth/login">
                        Login
                    </Link>
                </div>
            </CardFooter>
        </Card>
    );
};

export default Page;
