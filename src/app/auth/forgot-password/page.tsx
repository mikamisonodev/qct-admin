"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Mail } from "lucide-react";
import type { NextPage } from "next";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import authClient from "@/lib/auth-client";

const forgotPasswordSchema = z.object({
    email: z.email({ message: "Please enter a valid email address." }),
});

const Page: NextPage = () => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);

    const { control, handleSubmit, setError } = useForm<z.infer<typeof forgotPasswordSchema>>({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: {
            email: "",
        },
    });

    const onSubmit = async (body: z.infer<typeof forgotPasswordSchema>) => {
        setIsSubmitting(true);

        try {
            const { error } = await authClient.requestPasswordReset({
                redirectTo: `${window.location.origin}/auth/reset-password`,
                email: body.email,
            });

            if (error) {
                return setError("email", { message: error.message });
            }

            setIsSubmitted(true);
        } catch {
            return setError("email", { message: "An unexpected error occurred. Please try again." });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card className="w-full max-w-sm shadow-lg">
            <CardHeader>
                <CardTitle>Forgot your password?</CardTitle>
                <CardDescription>
                    {isSubmitted
                        ? "Check your email for a link to reset your password."
                        : "Enter your email and we'll send you a password reset link."}
                </CardDescription>
            </CardHeader>
            <CardContent>
                {isSubmitted ? (
                    <div className="text-sm text-muted-foreground">
                        If an account exists for the email address you entered, you will receive a reset link shortly.
                    </div>
                ) : (
                    <form id="form-forgot-password" onSubmit={handleSubmit(onSubmit)}>
                        <FieldGroup>
                            <Controller
                                name="email"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="form-forgot-password-email">Email</FieldLabel>
                                        <Input
                                            {...field}
                                            id="form-forgot-password-email"
                                            placeholder="your-email@example.com"
                                            aria-invalid={fieldState.invalid}
                                            autoComplete="email"
                                            autoFocus
                                        />
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                    </Field>
                                )}
                            />
                        </FieldGroup>
                    </form>
                )}
            </CardContent>
            <CardFooter className="flex-col gap-3">
                {isSubmitted ? (
                    <Link className={buttonVariants({ size: "lg", className: "w-full" })} href="/auth/login">
                        <ArrowLeft />
                        Back to login
                    </Link>
                ) : (
                    <Button
                        form="form-forgot-password"
                        size="lg"
                        className="w-full"
                        type="submit"
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? (
                            <>
                                <Spinner data-icon="inline-start" />
                                Sending...
                            </>
                        ) : (
                            <>
                                <Mail />
                                Send reset link
                            </>
                        )}
                    </Button>
                )}
                {!isSubmitted && (
                    <Link className="text-sm underline" href="/auth/login">
                        Back to login
                    </Link>
                )}
            </CardFooter>
        </Card>
    );
};

export default Page;
