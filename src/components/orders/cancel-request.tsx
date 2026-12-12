"use client";

import { useState } from "react";
import { toast } from "sonner";

export function CancelOrderRequest({ orderId }: { orderId: string }) {
  const [working, setWorking] = useState(false);
  async function requestCancellation() {
    if (!window.confirm("Send a cancellation request for this order?")) return;
    setWorking(true);
    const response = await fetch(`/api/orders/${orderId}/cancel`, { method: "POST" });
    const result = await response.json() as { message?: string };
    setWorking(false);
    if (!response.ok) { toast.error(result.message ?? "Could not send the request."); return; }
    toast.success("Cancellation request sent.");
    window.location.reload();
  }
  return <button className="commerce-secondary" type="button" disabled={working} onClick={requestCancellation}>{working ? "Sending…" : "Request cancellation"}</button>;
}
