"use client";

import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";

export function SubmitButton({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} type="submit" disabled={pending}>{pending && <LoaderCircle className="spin" size={15} />}{pending ? "Saving…" : children}</button>;
}

export function DestructiveSubmitButton({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} type="submit" disabled={pending} onClick={(event) => {
    if (!window.confirm("This action cannot be undone. Continue?")) event.preventDefault();
  }}>{pending && <LoaderCircle className="spin" size={15} />}{pending ? "Working..." : children}</button>;
}
