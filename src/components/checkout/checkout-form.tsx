"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { checkoutSchema, formatTaka } from "@/lib/commerce";
import type { z } from "zod";

type Address = { id: string; name: string; phone: string; line1: string; line2: string | null; city: string; district: string; postalCode: string | null; isDefault: boolean };
type CheckoutValues = z.infer<typeof checkoutSchema>;
type CheckoutInput = z.input<typeof checkoutSchema>;
type Item = { id: string; quantity: number; product: { name: string; price: number; stock: number; images: string[] }; variant: { label: string; value: string; priceAdjustment: number } | null };

export function CheckoutForm({ addresses, items, customer, shippingRates }: { addresses: Address[]; items: Item[]; customer: { name: string; email: string }; shippingRates: { dhaka: number; outsideDhaka: number } }) {
  const [addressList, setAddressList] = useState(addresses);
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [working, setWorking] = useState(false);
  const [addressMode, setAddressMode] = useState(addresses.length === 0);
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<CheckoutInput, unknown, CheckoutValues>({
    resolver: zodResolver(checkoutSchema), defaultValues: { addressId: addresses.find((address) => address.isDefault)?.id ?? addresses[0]?.id ?? "", paymentMethod: "COD", couponCode: "", billingName: customer.name, billingEmail: customer.email, billingPhone: "" },
  });
  const subtotal = items.reduce((sum, item) => sum + (item.product.price + (item.variant?.priceAdjustment ?? 0)) * item.quantity, 0);
  const selectedAddress = addressList.find((address) => address.id === watch("addressId"));
  const shipping = selectedAddress?.district.trim().toLowerCase() === "dhaka" ? shippingRates.dhaka : shippingRates.outsideDhaka;

  async function saveAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setWorking(true);
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/addresses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.get("name"), phone: form.get("phone"), line1: form.get("line1"), line2: form.get("line2"), city: form.get("city"), district: form.get("district"), postalCode: form.get("postalCode"), isDefault: true }) });
    const result = await response.json() as { address?: Address; message?: string };
    setWorking(false);
    if (!response.ok || !result.address) { toast.error(result.message ?? "Could not save this address."); return; }
    setAddressList((current) => [...current.map((address) => ({ ...address, isDefault: false })), result.address!]);
    setValue("addressId", result.address.id, { shouldValidate: true });
    setValue("billingPhone", result.address.phone, { shouldValidate: true });
    setAddressMode(false);
    toast.success("Delivery address saved.");
  }

  async function applyCoupon() {
    setWorking(true);
    const response = await fetch("/api/coupons/validate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: coupon }) });
    const result = await response.json() as { discount?: number; message?: string };
    setWorking(false);
    if (!response.ok) { setDiscount(0); setValue("couponCode", ""); toast.error(result.message ?? "Coupon could not be applied."); return; }
    setDiscount(result.discount ?? 0);
    setValue("couponCode", coupon.trim().toUpperCase());
    toast.success("Coupon applied.");
  }

  async function submit(values: CheckoutValues) {
    setWorking(true);
    try {
      const response = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const result = await response.json() as { redirectUrl?: string; message?: string };
      if (!response.ok || !result.redirectUrl) { toast.error(result.message ?? "Checkout could not be completed."); setWorking(false); return; }
      if (values.paymentMethod === "SSLCOMMERZ") window.location.assign(result.redirectUrl);
      else window.location.assign(result.redirectUrl);
    } catch { toast.error("Could not reach SmartShop. Please try again."); setWorking(false); }
  }

  return <div className="checkout-layout"><div className="checkout-form">
    <section className="commerce-panel"><div className="commerce-panel-title"><span>01</span><div><h2>Delivery address</h2><p>Where should we send your order?</p></div></div>
      {addressList.length > 0 && <div className="address-options">{addressList.map((address) => <label key={address.id} className="address-option"><input type="radio" form="checkout-order" value={address.id} {...register("addressId")} /><span><strong>{address.name} {address.isDefault && <small>DEFAULT</small>}</strong><span>{address.line1}{address.line2 ? `, ${address.line2}` : ""}</span><span>{address.city}, {address.district} {address.postalCode}</span><span>{address.phone}</span></span></label>)}</div>}{errors.addressId && <small className="field-error">Choose a delivery address.</small>}
      {addressMode ? <form className="address-fields" onSubmit={saveAddress}><div className="commerce-fields"><label>Name<input name="name" required minLength={2} maxLength={100} /></label><label>Phone<input name="phone" required autoComplete="tel" /></label><label className="field-wide">Address line<input name="line1" required minLength={4} maxLength={200} /></label><label className="field-wide">Apartment, suite (optional)<input name="line2" /></label><label>City<input name="city" required /></label><label>District<input name="district" required /></label><label>Postal code<input name="postalCode" /></label></div><button className="commerce-secondary" disabled={working}>Save address</button></form> : <button className="commerce-text-button" type="button" onClick={() => setAddressMode(true)}>+ Add another address</button>}
    </section>
    <form id="checkout-order" onSubmit={handleSubmit(submit)}>
    <section className="commerce-panel"><div className="commerce-panel-title"><span>02</span><div><h2>Billing information</h2><p>Order updates go to your account email.</p></div></div><div className="commerce-fields"><label>Name<input {...register("billingName")} autoComplete="name" />{errors.billingName && <small className="field-error">Enter your name.</small>}</label><label>Email<input type="email" {...register("billingEmail")} autoComplete="email" readOnly />{errors.billingEmail && <small className="field-error">Enter a valid email.</small>}</label><label>Phone<input {...register("billingPhone")} autoComplete="tel" />{errors.billingPhone && <small className="field-error">Enter a valid phone.</small>}</label></div></section>
    <section className="commerce-panel"><div className="commerce-panel-title"><span>03</span><div><h2>Delivery method</h2><p>Charges and delivery estimates are based on the delivery district.</p></div></div><p className="delivery-summary">{selectedAddress?.district.trim().toLowerCase() === "dhaka" ? "Inside Dhaka · 1–2 business days" : "Outside Dhaka · 3–5 business days"}</p></section>
    <section className="commerce-panel"><div className="commerce-panel-title"><span>04</span><div><h2>Payment</h2><p>Select how you&apos;d like to pay.</p></div></div><label className="payment-option"><input type="radio" value="COD" {...register("paymentMethod")} /><span><strong>Cash on delivery</strong><small>Pay when your order arrives.</small></span></label><label className="payment-option"><input type="radio" value="SSLCOMMERZ" {...register("paymentMethod")} /><span><strong>Online payment</strong><small>Secure checkout with SSLCommerz.</small></span></label></section>
    <section className="commerce-panel coupon-box"><div className="commerce-panel-title"><span>05</span><div><h2>Have a coupon?</h2><p>Eligible offers are checked securely at checkout.</p></div></div><div className="coupon-entry"><input aria-label="Coupon code" value={coupon} onChange={(event) => { setCoupon(event.target.value); setDiscount(0); setValue("couponCode", ""); }} placeholder="Enter code" /><button type="button" className="commerce-secondary" onClick={applyCoupon} disabled={working || !coupon.trim()}>Apply</button></div></section>
    <button className="commerce-primary" disabled={working || items.length === 0}>{working ? "Processing…" : "Place order"}</button></form>
  </div><aside className="commerce-panel order-summary"><span className="commerce-eyebrow">YOUR ORDER</span><h2>Order summary</h2><div className="summary-lines">{items.map((item) => <div className="summary-item" key={item.id}><span className="summary-quantity">{item.quantity}</span><span>{item.product.name}{item.variant && <small className="table-subtext">{item.variant.label}: {item.variant.value}</small>}</span><strong>{formatTaka((item.product.price + (item.variant?.priceAdjustment ?? 0)) * item.quantity)}</strong></div>)}</div><div className="summary-total"><span>Subtotal</span><strong>{formatTaka(subtotal)}</strong></div><div className="summary-total"><span>Shipping</span><strong>{formatTaka(shipping)}</strong></div>{discount > 0 && <div className="summary-total discount-total"><span>Discount</span><strong>−{formatTaka(discount)}</strong></div>}<div className="summary-grand"><span>Total payable</span><strong>{formatTaka(Math.max(0, subtotal + shipping - discount))}</strong></div><p className="summary-note">Final prices and stock are checked again when you place the order.</p></aside></div>;
}
