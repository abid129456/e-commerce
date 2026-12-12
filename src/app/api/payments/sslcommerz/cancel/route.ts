import { NextResponse } from "next/server";
import { isCallbackConflict, processSslCallback } from "@/lib/payment-callback";
import { PaymentConfigurationError } from "@/lib/sslcommerz";

export async function POST(request: Request) {
  try {
    const result = await processSslCallback(await request.formData(), true);
    const base = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
    return NextResponse.redirect(new URL(`/orders/${result.orderId}?payment=${result.paid ? "paid" : "cancelled"}`, base), 303);
  } catch (error) {
    if (error instanceof PaymentConfigurationError || isCallbackConflict(error)) return NextResponse.json({ message: "Payment status is being verified. Retry shortly." }, { status: 503 });
    console.error("SSLCommerz cancellation callback rejected", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ message: "Payment status could not be verified." }, { status: 400 });
  }
}
