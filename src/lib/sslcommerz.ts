import { z } from "zod";

const gatewaySchema = z.object({
  status: z.string().optional(),
  failedreason: z.string().optional(),
  GatewayPageURL: z.url().optional(),
  sessionkey: z.string().optional(),
});

const validationSchema = z.object({
  status: z.string(),
  tran_id: z.string(),
  val_id: z.string(),
  amount: z.union([z.string(), z.number()]),
  currency: z.string(),
  store_id: z.string().optional(),
  currency_type: z.string(),
  currency_amount: z.union([z.string(), z.number()]),
  risk_level: z.union([z.string(), z.number()]),
});

const transactionQuerySchema = z.object({
  APIConnect: z.string().optional(),
  no_of_trans_found: z.union([z.string(), z.number()]).optional(),
  element: z.union([z.array(z.object({
    status: z.string().optional(), tran_id: z.string().optional(), amount: z.union([z.string(), z.number()]).optional(), currency: z.string().optional(), currency_type: z.string().optional(), currency_amount: z.union([z.string(), z.number()]).optional(),
  }).passthrough()), z.object({ status: z.string().optional(), tran_id: z.string().optional(), amount: z.union([z.string(), z.number()]).optional(), currency: z.string().optional(), currency_type: z.string().optional(), currency_amount: z.union([z.string(), z.number()]).optional() }).passthrough()]).optional(),
}).passthrough();

export class PaymentConfigurationError extends Error {}

function config() {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  const isLive = process.env.SSLCOMMERZ_IS_LIVE === "true";
  if (!storeId || !storePassword) throw new PaymentConfigurationError("SSLCommerz credentials are not configured.");
  if (isLive && process.env.SSLCOMMERZ_LIVE_CONFIRM !== "YES") throw new PaymentConfigurationError("Live payments require SSLCOMMERZ_LIVE_CONFIRM=YES.");
  const base = isLive ? "https://securepay.sslcommerz.com" : "https://sandbox.sslcommerz.com";
  return { storeId, storePassword, base };
}

export async function initiateSslPayment(input: {
  tranId: string; amount: number; customerName: string; email: string; phone: string;
  address: { line1: string; line2: string | null; city: string; district: string; postalCode: string | null };
  orderId: string;
}) {
  if (input.amount < 10 || input.amount > 500000) throw new Error("SSLCommerz requires an order amount from BDT 10 to BDT 500,000.");
  const { storeId, storePassword, base } = config();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl || !/^https:\/\//.test(appUrl) && process.env.NODE_ENV === "production") throw new PaymentConfigurationError("NEXT_PUBLIC_APP_URL must be set to the public HTTPS site URL.");
  const origin = appUrl ?? "http://localhost:3000";
  const body = new URLSearchParams({
    store_id: storeId, store_passwd: storePassword, total_amount: input.amount.toFixed(2), currency: "BDT", tran_id: input.tranId,
    success_url: `${origin}/api/payments/sslcommerz/success`, fail_url: `${origin}/api/payments/sslcommerz/fail`, cancel_url: `${origin}/api/payments/sslcommerz/cancel`, ipn_url: `${origin}/api/payments/sslcommerz/ipn`,
    shipping_method: "YES", product_name: "SmartShop order", product_category: "ecommerce", product_profile: "general",
    cus_name: input.customerName, cus_email: input.email, cus_add1: input.address.line1, cus_add2: input.address.line2 ?? "", cus_city: input.address.city,
    cus_state: input.address.district, cus_postcode: input.address.postalCode ?? "", cus_country: "Bangladesh", cus_phone: input.phone,
    ship_name: input.customerName, ship_add1: input.address.line1, ship_add2: input.address.line2 ?? "", ship_city: input.address.city,
    ship_state: input.address.district, ship_postcode: input.address.postalCode ?? "", ship_country: "Bangladesh", value_a: input.orderId,
  });
  const response = await fetch(`${base}/gwprocess/v4/api.php`, { method: "POST", body, cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("SSLCommerz session initialization failed.");
  const payload = gatewaySchema.safeParse(await response.json());
  if (!payload.success || payload.data.status !== "SUCCESS" || !payload.data.GatewayPageURL || !payload.data.sessionkey) throw new Error("SSLCommerz did not return a valid payment session.");
  const gateway = new URL(payload.data.GatewayPageURL);
  if (!["sandbox.sslcommerz.com", "securepay.sslcommerz.com"].includes(gateway.hostname) || gateway.protocol !== "https:") throw new Error("SSLCommerz returned an unexpected payment URL.");
  return { url: gateway.toString(), sessionKey: payload.data.sessionkey };
}

export async function validateSslSuccess(valId: string) {
  const { storeId, storePassword, base } = config();
  const url = new URL(`${base}/validator/api/validationserverAPI.php`);
  url.search = new URLSearchParams({ val_id: valId, store_id: storeId, store_passwd: storePassword, format: "json" }).toString();
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("SSLCommerz transaction validation could not be reached.");
  const parsed = validationSchema.safeParse(await response.json());
  if (!parsed.success) throw new Error("SSLCommerz returned an invalid validation response.");
  return parsed.data;
}

export async function querySslTransaction(tranId: string) {
  const { storeId, storePassword, base } = config();
  const url = new URL(`${base}/validator/api/merchantTransIDvalidationAPI.php`);
  url.search = new URLSearchParams({ tran_id: tranId, store_id: storeId, store_passwd: storePassword, format: "json" }).toString();
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("SSLCommerz transaction lookup could not be reached.");
  const parsed = transactionQuerySchema.safeParse(await response.json());
  if (!parsed.success) throw new Error("SSLCommerz returned an invalid transaction lookup response.");
  const entries = Array.isArray(parsed.data.element) ? parsed.data.element : parsed.data.element ? [parsed.data.element] : [];
  return entries;
}
