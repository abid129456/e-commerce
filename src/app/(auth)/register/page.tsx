import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Sparkles } from "lucide-react";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Create an account", robots: { index: false, follow: false } };

export default function RegisterPage() {
  return <main className="auth-page"><Link href="/" className="auth-back"><ArrowLeft size={15} /> Back to SmartShop</Link><section className="auth-card"><Link href="/" className="auth-brand"><span><Sparkles size={18} /></span> smartshop</Link><span className="auth-eyebrow">A GOOD PLACE TO BEGIN</span><h1>Make yourself<br /><em>at home.</em></h1><p className="auth-intro">Create an account and keep all your good finds in one place.</p><RegisterForm /><p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p><small className="auth-terms">By continuing, you agree to our terms and privacy policy.</small></section><aside className="auth-aside"><span>GOOD THINGS,<br />CHOSEN <em>WELL.</em></span><p>A thoughtful little corner of the internet, made for the way you live.</p></aside></main>;
}
