import { auth } from "../../../../auth";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/commerce";
import { CheckoutError, createOrderFromCart, releaseOrderInventory } from "@/lib/orders";
import { sendOrderEmail } from "@/lib/email";
import { initiateSslPayment, PaymentConfigurationError } from "@/lib/sslcommerz";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ message: "Sign in to place an order." }, { status: 401 });
  const active = await prisma.user.findUnique({ where: { id: userId }, select: { status: true, email: true } });
  if (active?.status !== "ACTIVE") return NextResponse.json({ message: "Your account cannot place an order." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid checkout request." }, { status: 400 }); }
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Check your contact details and payment method." }, { status: 400 });
  let order;
  try {
    order = await createOrderFromCart(userId, { ...parsed.data, billingEmail: active.email });
  } catch (error) {
    if (error instanceof CheckoutError) return NextResponse.json({ message: error.message }, { status: 400 });
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") return NextResponse.json({ message: "Inventory changed during checkout. Please try again." }, { status: 409 });
    console.error("Order creation failed", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ message: "We could not place the order. Please try again." }, { status: 500 });
  }
  if (parsed.data.paymentMethod === "COD") {
    await sendOrderEmail(order.customerEmail, `SmartShop order ${order.orderNumber} confirmed`, `Your order ${order.orderNumber} is confirmed. Total: BDT ${order.total.toFixed(2)}. Delivery estimate: ${order.estimatedDelivery}.`);
    return NextResponse.json({ orderId: order.id, orderNumber: order.orderNumber, redirectUrl: `/orders/${order.id}` }, { status: 201 });
  }
  try {
    const gateway = await initiateSslPayment({
      tranId: order.payment!.id, amount: order.total, customerName: order.customerName, email: order.customerEmail, phone: order.customerPhone,
      address: { line1: order.shippingLine1, line2: order.shippingLine2, city: order.shippingCity, district: order.shippingDistrict, postalCode: order.shippingPostalCode }, orderId: order.id,
    });
    await prisma.payment.update({ where: { id: order.payment!.id }, data: { gatewaySession: gateway.sessionKey } });
    return NextResponse.json({ orderId: order.id, orderNumber: order.orderNumber, redirectUrl: gateway.url }, { status: 201 });
  } catch (error) {
    await prisma.payment.update({ where: { id: order.payment!.id }, data: { status: "FAILED" } });
    await releaseOrderInventory(order.id);
    if (error instanceof PaymentConfigurationError) return NextResponse.json({ message: "Online payment is not configured yet. Your cart is available to try again." }, { status: 503 });
    console.error("SSLCommerz initialization failed", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ message: "The payment provider could not start a session. Your cart is available to try again." }, { status: 502 });
  }
}




// import { auth } from "../../../../auth";
// import { Prisma } from "@prisma/client";
// import { NextResponse } from "next/server";
// import { checkoutSchema } from "@/lib/commerce";
// import {
//   CheckoutError,
//   createOrderFromCart,
//   releaseOrderInventory,
// } from "@/lib/orders";
// import { sendOrderEmail } from "@/lib/email";
// import {
//   initiateSslPayment,
//   PaymentConfigurationError,
// } from "@/lib/sslcommerz";
// import { prisma } from "@/lib/prisma";

// export async function POST(request: Request) {
//   const session = await auth();
//   const userId = session?.user?.id;

//   if (!userId) {
//     return NextResponse.json(
//       { message: "Sign in to place an order." },
//       { status: 401 }
//     );
//   }

//   try {
//     const active = await prisma.user.findUnique({
//       where: { id: userId },
//       select: { status: true, email: true },
//     });

//     if (active?.status !== "ACTIVE") {
//       return NextResponse.json(
//         { message: "Your account cannot place an order." },
//         { status: 403 }
//       );
//     }

//     let body: unknown;

//     try {
//       body = await request.json();
//     } catch {
//       return NextResponse.json(
//         { message: "Invalid checkout request." },
//         { status: 400 }
//       );
//     }

//     const parsed = checkoutSchema.safeParse(body);

//     if (!parsed.success) {
//       return NextResponse.json(
//         { message: "Check your contact details and payment method." },
//         { status: 400 }
//       );
//     }

//     let order;

//     try {
//       order = await createOrderFromCart(userId, {
//         ...parsed.data,
//         billingEmail: active.email,
//       });
//     } catch (error) {
//       console.error("========== CHECKOUT ERROR ==========");

//       if (error instanceof Prisma.PrismaClientKnownRequestError) {
//         console.error("ERROR CODE:", error.code);
//         console.error("ERROR MESSAGE:", error.message);
//         console.error("ERROR META:", error.meta);
//       } else {
//         console.error("ERROR:", error);
//       }

//       console.error("====================================");

//       if (error instanceof CheckoutError) {
//         return NextResponse.json(
//           { message: error.message },
//           { status: 400 }
//         );
//       }

//       if (
//         error instanceof Prisma.PrismaClientKnownRequestError &&
//         error.code === "P2034"
//       ) {
//         return NextResponse.json(
//           { message: "Inventory changed during checkout. Please try again." },
//           { status: 409 }
//         );
//       }

//       return NextResponse.json(
//         { message: "We could not place the order. Please try again." },
//         { status: 500 }
//       );
//     }

//     if (parsed.data.paymentMethod === "COD") {
//       try {
//         await sendOrderEmail(
//           order.customerEmail,
//           `SmartShop order ${order.orderNumber} confirmed`,
//           `Your order ${order.orderNumber} is confirmed. Total: BDT ${order.total.toFixed(2)}. Delivery estimate: ${order.estimatedDelivery}.`
//         );
//       } catch (error) {
//         console.error("Order email failed:", error);
//       }

//       return NextResponse.json(
//         {
//           orderId: order.id,
//           orderNumber: order.orderNumber,
//           redirectUrl: `/orders/${order.id}`,
//         },
//         { status: 201 }
//       );
//     }

//     try {
//       const gateway = await initiateSslPayment({
//         tranId: order.payment!.id,
//         amount: order.total,
//         customerName: order.customerName,
//         email: order.customerEmail,
//         phone: order.customerPhone,
//         address: {
//           line1: order.shippingLine1,
//           line2: order.shippingLine2,
//           city: order.shippingCity,
//           district: order.shippingDistrict,
//           postalCode: order.shippingPostalCode,
//         },
//         orderId: order.id,
//       });

//       await prisma.payment.update({
//         where: { id: order.payment!.id },
//         data: { gatewaySession: gateway.sessionKey },
//       });

//       return NextResponse.json(
//         {
//           orderId: order.id,
//           orderNumber: order.orderNumber,
//           redirectUrl: gateway.url,
//         },
//         { status: 201 }
//       );
//     } catch (error) {
//       console.error("SSLCommerz initialization failed:", error);

//       await prisma.payment.update({
//         where: { id: order.payment!.id },
//         data: { status: "FAILED" },
//       });

//       await releaseOrderInventory(order.id);

//       if (error instanceof PaymentConfigurationError) {
//         return NextResponse.json(
//           {
//             message:
//               "Online payment is not configured yet. Your cart is available to try again.",
//           },
//           { status: 503 }
//         );
//       }

//       return NextResponse.json(
//         {
//           message:
//             "The payment provider could not start a session. Your cart is available to try again.",
//         },
//         { status: 502 }
//       );
//     }
//   } catch (error) {
//     console.error("Checkout route failed:", error);

//     return NextResponse.json(
//       { message: "Checkout failed. Please try again." },
//       { status: 500 }
//     );
//   }
// }
