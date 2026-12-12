import { NextResponse } from "next/server";
import { isCallbackConflict, processSslCallback } from "@/lib/payment-callback";
import { PaymentConfigurationError } from "@/lib/sslcommerz";

export async function POST(request: Request) {
  try {
    await processSslCallback(await request.formData(), true);
    return new NextResponse("IPN received", { status: 200 });
  } catch (error) {
    if (error instanceof PaymentConfigurationError || isCallbackConflict(error)) return new NextResponse("Retry later", { status: 503 });
    console.error("SSLCommerz IPN rejected", error instanceof Error ? error.message : "unknown");
    return new NextResponse("Invalid notification", { status: 400 });
  }
}
