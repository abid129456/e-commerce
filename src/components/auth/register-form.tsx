"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const schema = z.object({ name: z.string().trim().min(2, "Enter your name").max(80), email: z.email("Enter a valid email address"), password: z.string().min(10, "Use at least 10 characters").max(128) });
type Values = z.infer<typeof schema>;

export function RegisterForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: Values) => {
    setServerError("");
    try {
      const response = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const result = await response.json() as { message?: string };
      if (!response.ok) { setServerError(result.message ?? "We could not create your account."); return; }
      toast.success("Your SmartShop account is ready.");
      router.push("/login?registered=1");
    } catch {
      setServerError("We could not reach SmartShop. Please try again.");
    }
  };

  return <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
    <label htmlFor="register-name">Your name</label><input id="register-name" autoComplete="name" placeholder="How should we call you?" {...register("name")} />{errors.name && <small className="field-error">{errors.name.message}</small>}
    <label htmlFor="register-email">Email address</label><input id="register-email" type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />{errors.email && <small className="field-error">{errors.email.message}</small>}
    <label htmlFor="register-password">Password</label><div className="password-field"><input id="register-password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="At least 10 characters" {...register("password")} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{errors.password && <small className="field-error">{errors.password.message}</small>}
    {serverError && <p className="form-error" role="alert">{serverError}</p>}
    <button className="auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? <LoaderCircle size={16} className="spin" /> : null}{isSubmitting ? "Creating your account…" : "Create my account"}</button>
    <p className="auth-hint">Already shopping with us? <Link href="/login">Sign in here</Link></p>
  </form>;
}
