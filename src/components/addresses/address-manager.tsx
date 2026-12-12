"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

type Address = { id: string; name: string; phone: string; line1: string; line2: string | null; city: string; district: string; postalCode: string | null; isDefault: boolean };
type Values = { name: string; phone: string; line1: string; line2: string; city: string; district: string; postalCode: string; isDefault: boolean };

export function AddressManager({ initial }: { initial: Address[] }) {
  const [addresses, setAddresses] = useState(initial);
  const [editing, setEditing] = useState<Address | null>(null);
  const [working, setWorking] = useState(false);
  const { register, handleSubmit, reset } = useForm<Values>();
  function edit(address: Address) { setEditing(address); reset({ ...address, line2: address.line2 ?? "", postalCode: address.postalCode ?? "" }); }
  function add() { setEditing(null); reset({ name: "", phone: "", line1: "", line2: "", city: "", district: "", postalCode: "", isDefault: addresses.length === 0 }); }
  async function save(values: Values) {
    setWorking(true);
    const response = await fetch(editing ? `/api/addresses/${editing.id}` : "/api/addresses", { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
    const result = await response.json() as { address?: Address; message?: string };
    setWorking(false);
    if (!response.ok) { toast.error(result.message ?? "Address could not be saved."); return; }
    const refreshed = await fetch("/api/addresses", { cache: "no-store" }).then((item) => item.json()) as { addresses: Address[] };
    setAddresses(refreshed.addresses);
    setEditing(null); add(); toast.success("Address saved.");
  }
  async function remove(id: string) {
    if (!window.confirm("Delete this saved address?")) return;
    const response = await fetch(`/api/addresses/${id}`, { method: "DELETE" });
    const result = await response.json() as { message?: string };
    if (!response.ok) { toast.error(result.message ?? "Address could not be deleted."); return; }
    const refreshed = await fetch("/api/addresses", { cache: "no-store" }).then((item) => item.json()) as { addresses: Address[] };
    setAddresses(refreshed.addresses);
    if (editing?.id === id) add();
    toast.success("Address removed.");
  }
  return <div className="address-manager"><section className="commerce-panel"><div className="commerce-panel-title"><span>+</span><div><h2>{editing ? "Edit address" : "Add a delivery address"}</h2><p>Saved addresses are private to your account.</p></div></div><form onSubmit={handleSubmit(save)} className="commerce-fields"><label>Name<input {...register("name", { required: true })} required /></label><label>Phone<input {...register("phone", { required: true })} required /></label><label className="field-wide">Address line<input {...register("line1", { required: true })} required /></label><label className="field-wide">Apartment, suite<input {...register("line2")} /></label><label>City<input {...register("city", { required: true })} required /></label><label>District<input {...register("district", { required: true })} required /></label><label>Postal code<input {...register("postalCode")} /></label><label><input type="checkbox" {...register("isDefault")} /> Set as default</label><div className="field-wide"><button className="commerce-primary" disabled={working}>{working ? "Saving…" : editing ? "Update address" : "Save address"}</button>{editing && <button className="commerce-text-button" type="button" onClick={add}>Cancel edit</button>}</div></form></section><section className="commerce-panel"><h2>Saved addresses</h2>{addresses.map((address) => <article className="address-option" key={address.id}><span><strong>{address.name} {address.isDefault && <small>DEFAULT</small>}</strong><span>{address.line1}{address.line2 ? `, ${address.line2}` : ""}</span><span>{address.city}, {address.district} {address.postalCode}</span><span>{address.phone}</span></span><span className="table-actions"><button type="button" onClick={() => edit(address)}>Edit</button><button type="button" onClick={() => remove(address.id)}>Delete</button></span></article>)}{addresses.length === 0 && <p>No saved addresses yet.</p>}</section></div>;
}
