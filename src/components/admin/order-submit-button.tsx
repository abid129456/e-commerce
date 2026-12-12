"use client";

import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";

export function OrderSubmitButton() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} onClick={(event) => {
    const status = event.currentTarget.form && new FormData(event.currentTarget.form).get("status");
    if (status === "CANCELLED" && !window.confirm("Cancel this order and return its reserved stock?")) event.preventDefault();
  }}>{pending && <LoaderCircle className="spin" size={15} />}{pending ? "Saving..." : "Save change"}</button>;
}
