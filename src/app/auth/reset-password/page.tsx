"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import type { NextPage } from "next";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import authClient from "@/lib/auth-client";

const resetPasswordSchema = z
    .object({
        password: z.string().min(6, { message: "Password must be at least 6 characters long." }),
        confirmPassword: z.string().min(6, { message: "Password must be at least 6 characters long." }),
    })
    .refine(data => data.password === data.confirmPassword, {
        message: "Passwords do not match.",
        path: ["confirmPassword"],
    });

const Page: NextPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const {
        control,
        handleSubmit,
        setError,
        formState: { errors },
    } = useForm<z.infer<typeof resetPasswordSchema>>({
        resolver: zodResolver(resetPasswordSchema),
        defaultValues: {
            password: "",
            confirmPassword: "",
        },
    });

    const onSubmit = async (data: z.infer<typeof resetPasswordSchema>) => {
        const token = searchParams.get("token");

        if (!token) {
            return setError("root", { message: "This password reset link is invalid or has expired." });
        }

        setIsSubmitting(true);

        try {
            const { error } = await authClient.resetPassword({
                newPassword: data.password,
                token,
            });

            if (error) {
                return setError("root", { message: error.message });
            }

            router.replace("/auth/login");
        } catch {
            return setError("root", { message: "An unexpected error occurred. Please try again." });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card className="w-full max-w-sm shadow-lg">
            <CardHeader>
                <CardTitle>Reset your password</CardTitle>
                <CardDescription>Enter a new password for your account.</CardDescription>
            </CardHeader>
            <CardContent>
                <form id="form-reset-password" onSubmit={handleSubmit(onSubmit)}>
                    <FieldGroup>
                        <Controller
                            name="password"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-reset-password-password">New password</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-reset-password-password"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Please check behind you :)"
                                        autoComplete="new-password"
                                        type="password"
                                        autoFocus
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
                                    <FieldLabel htmlFor="form-reset-password-confirm-password">
                                        Confirm password
                                    </FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-reset-password-confirm-password"
                                        placeholder="Are you sure no one behind you?"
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
                <Button form="form-reset-password" size="lg" className="w-full" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                        <>
                            <Spinner data-icon="inline-start" />
                            Resetting...
                        </>
                    ) : (
                        <>
                            <KeyRound />
                            Reset password
                        </>
                    )}
                </Button>
                <Link className="text-sm underline" href="/auth/login">
                    Back to login
                </Link>
            </CardFooter>
        </Card>
    );
};

export default Page;
