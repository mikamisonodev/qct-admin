"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn } from "lucide-react";
import type { NextPage } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import authClient from "@/lib/auth-client";

const loginSchema = z.object({
    email: z.email({ message: "Please enter a valid email address." }),
    password: z.string().min(6, { message: "Password must be at least 6 characters long." }),
    rememberMe: z.boolean(),
});

const Page: NextPage = () => {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const { control, handleSubmit, setError } = useForm<z.infer<typeof loginSchema>>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: "",
            password: "",
            rememberMe: true,
        },
    });

    const onSubmit = async (data: z.infer<typeof loginSchema>) => {
        setIsSubmitting(true);

        try {
            const { error } = await authClient.signIn.email({
                email: data.email,
                password: data.password,
                rememberMe: data.rememberMe,
            });

            if (error) {
                setError("email", { message: error.message });
                setError("password", { message: error.message });
            } else {
                router.replace("/dashboard");
            }
        } catch {
            setError("email", { message: "An unexpected error occurred. Please try again." });
            setError("password", { message: "An unexpected error occurred. Please try again." });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card className="w-full max-w-sm shadow-lg">
            <CardHeader>
                <CardTitle>Login to your account</CardTitle>
                <CardDescription>Enter your email below to login to your account</CardDescription>
            </CardHeader>
            <CardContent>
                <form id="form-login" onSubmit={handleSubmit(onSubmit)}>
                    <FieldGroup>
                        <Controller
                            name="email"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-login-email">Email</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-login-email"
                                        placeholder="your-email@example.com"
                                        aria-invalid={fieldState.invalid}
                                        autoComplete="email"
                                        autoFocus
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
                                    <FieldLabel
                                        className="flex items-start justify-between"
                                        htmlFor="form-login-password"
                                    >
                                        <span>Password</span>
                                        <Link className="text-xs underline" href="/auth/forgot-password">
                                            Forgot password?
                                        </Link>
                                    </FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-login-password"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Is someone behind you?"
                                        autoComplete="current-password"
                                        type="password"
                                        autoFocus
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="rememberMe"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid} orientation="horizontal">
                                    <Checkbox
                                        name={field.name}
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                        onBlur={field.onBlur}
                                        ref={field.ref}
                                        disabled={field.disabled}
                                    />
                                    <FieldLabel htmlFor="form-login-remember-me">Remember me</FieldLabel>
                                </Field>
                            )}
                        />
                    </FieldGroup>
                </form>
            </CardContent>
            <CardFooter>
                <Button form="form-login" size="lg" className="w-full" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                        <>
                            <Spinner data-icon="inline-start" />
                            Logging in...
                        </>
                    ) : (
                        <>
                            <LogIn />
                            Login
                        </>
                    )}
                </Button>
            </CardFooter>
        </Card>
    );
};

export default Page;
