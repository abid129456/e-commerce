"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { clearGuestCart, clearGuestWishlist, readGuestCart, readGuestWishlist } from "@/lib/guest-commerce";

const schema = z.object({ email: z.email("Enter a valid email address"), password: z.string().min(1, "Enter your password").max(128) });
type Values = z.infer<typeof schema>;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: Values) => {
    setServerError("");
    const result = await signIn("credentials", { email: values.email, password: values.password, redirect: false });
    if (!result || result.error) {
      setServerError("We couldn’t sign you in. Check your details or contact support.");
      return;
    }
    let migrationMessage = "";
    const guestCart = readGuestCart();
    if (guestCart.length) {
      try {
        const response = await fetch("/api/cart/migrate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: guestCart }) });
        if (response.ok) { clearGuestCart(); const migrated = await response.json() as { skipped?: number; clamped?: number }; if ((migrated.skipped ?? 0) + (migrated.clamped ?? 0) > 0) migrationMessage = " Some saved cart quantities changed to match current availability."; }
        else migrationMessage = " Your device cart will be merged when you open it.";
      } catch { migrationMessage = " Your device cart will be merged when you open it."; }
    }
    const guestWishlist = readGuestWishlist();
    if (guestWishlist.length) {
      try {
        const response = await fetch("/api/wishlist/migrate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productIds: guestWishlist }) });
        if (response.ok) clearGuestWishlist(); else migrationMessage = " Your saved list will be merged when you open it.";
      } catch { migrationMessage = " Your saved list will be merged when you open it."; }
    }
    toast.success(`Welcome back to SmartShop.${migrationMessage}`);
    const callbackUrl = searchParams.get("callbackUrl");
    router.push(callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/auth/redirect");
  };

  return <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
    {searchParams.get("registered") && <p className="form-success" role="status">Your account is ready. Sign in to continue.</p>}
    <label htmlFor="login-email">Email address</label><input id="login-email" type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />{errors.email && <small className="field-error">{errors.email.message}</small>}
    <label htmlFor="login-password">Password</label><div className="password-field"><input id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Your password" {...register("password")} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{errors.password && <small className="field-error">{errors.password.message}</small>}
    {serverError && <p className="form-error" role="alert">{serverError}</p>}
    <button className="auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? <LoaderCircle size={16} className="spin" /> : null}{isSubmitting ? "Signing you in…" : "Sign in"}</button>
    <p className="auth-hint">New to SmartShop? <a href="/register">Create an account</a></p>
  </form>;
}
