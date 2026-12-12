import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return <main className="auth-page"><Link href="/" className="auth-back"><ArrowLeft size={15} /> Back to SmartShop</Link><section className="auth-card"><Link href="/" className="auth-brand"><span><Sparkles size={18} /></span> smartshop</Link><span className="auth-eyebrow">WELCOME BACK</span><h1>Good to see<br /><em>you again.</em></h1><p className="auth-intro">Sign in and pick up where the good stuff begins.</p><Suspense fallback={<div className="auth-form" aria-busy="true" />}><LoginForm /></Suspense><p className="auth-switch">New to SmartShop? <Link href="/register">Create an account</Link></p><small className="auth-terms">Your account details are kept private and secure.</small></section><aside className="auth-aside"><span>LESS SEARCHING.<br />MORE <em>FINDING.</em></span><p>Come on in. Your next favorite thing might be just around the corner.</p></aside></main>;
}
