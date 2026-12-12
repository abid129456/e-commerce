import { NextResponse } from "next/server";
import { isCallbackConflict, processSslCallback } from "@/lib/payment-callback";
import { PaymentConfigurationError } from "@/lib/sslcommerz";

export async function POST(request: Request) {
  try {
    const result = await processSslCallback(await request.formData(), false);
    const base = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
    const resultFlag = result.paid ? "paid" : result.riskHold ? "review" : "pending";
    return NextResponse.redirect(new URL(`/orders/${result.orderId}?payment=${resultFlag}`, base), 303);
  } catch (error) {
    if (error instanceof PaymentConfigurationError) return NextResponse.json({ message: "Payment validation is not configured." }, { status: 503 });
    if (isCallbackConflict(error)) return NextResponse.json({ message: "Payment notification is being processed. Retry shortly." }, { status: 503 });
    console.error("SSLCommerz success callback rejected", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ message: "Payment could not be verified. Contact support with your order number." }, { status: 400 });
  }
}
