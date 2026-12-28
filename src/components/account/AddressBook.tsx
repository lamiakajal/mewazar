"use client";

import React, { useState } from "react";
import { Home, MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { accountInputClass, type AccountData, type SavedAddress } from "@/components/account/types";
import Tr from "@/components/ui/Tr";
import { useLocale } from "@/i18n/useLocale";
import { useConfirm } from "@/context/ConfirmContext";

const EMPTY: SavedAddress = { label: "Home", fullName: "", phone: "", address: "", city: "", postalCode: "", isDefault: false };

/** Up to five saved delivery addresses; the default one fills the checkout form. */
export default function AddressBook({ account, onSaved }: { account: AccountData; onSaved: (a: AccountData) => void }) {
  const confirm = useConfirm();
  const { tr } = useLocale();
  const toast = useToast();
  const [list, setList] = useState<SavedAddress[]>(account.addresses);
  const [editing, setEditing] = useState<{ index: number; draft: SavedAddress } | null>(null);
  const [saving, setSaving] = useState(false);

  const persist = async (next: SavedAddress[]) => {
    setSaving(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addresses: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save");
      setList(data.account.addresses);
      onSaved(data.account);
      toast.success("Addresses saved");
      return true;
    } catch (err) {
      toast.error("Could not save the address", err instanceof Error ? err.message : "Please try again");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const startAdd = () => setEditing({ index: -1, draft: { ...EMPTY, fullName: account.name, phone: account.phone, isDefault: list.length === 0 } });

  const saveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const next = editing.index === -1 ? [...list, editing.draft] : list.map((a, i) => (i === editing.index ? editing.draft : a));
    // Making this one the default removes the flag from the others
    const normalised = editing.draft.isDefault ? next.map((a) => ({ ...a, isDefault: a === editing.draft })) : next;
    if (await persist(normalised)) setEditing(null);
  };

  const setDefault = (index: number) => persist(list.map((a, i) => ({ ...a, isDefault: i === index })));
  const remove = async (index: number) => {
    if (await confirm({ title: "Delete this address?", confirmLabel: "Delete", danger: true })) persist(list.filter((_, i) => i !== index));
  };

  const patchDraft = (p: Partial<SavedAddress>) => editing && setEditing({ ...editing, draft: { ...editing.draft, ...p } });

  return (
    <section className="space-y-4 rounded-2xl border border-stone-200 bg-surface p-5 shadow-soft" aria-labelledby="addresses-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="addresses-heading" className="font-display text-lg font-bold text-stone-900"><Tr>Saved addresses</Tr></h2>
        {list.length < 5 && !editing && (
          <button type="button" onClick={startAdd} className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 hover:border-gold-500 cursor-pointer">
            <Plus className="h-3.5 w-3.5" /> <Tr>Add address</Tr>
          </button>
        )}
      </div>

      {list.length === 0 && !editing && (
        <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500"><Tr>No saved addresses yet. Add one and checkout will be filled in for you.</Tr></p>
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((a, i) => (
          <li key={`${a.label}-${i}`} className="rounded-xl border border-stone-200 p-4 text-sm">
            <div className="flex items-start justify-between gap-2">
              <p className="flex items-center gap-1.5 font-bold text-stone-800">
                {a.label.toLowerCase() === "home" ? <Home className="h-4 w-4 text-gold-600" /> : <MapPin className="h-4 w-4 text-gold-600" />}
                {a.label}
              </p>
              {a.isDefault && (
                <span className="flex items-center gap-1 rounded-full bg-gold-100 px-2 py-0.5 text-xs font-bold text-gold-800">
                  <Star className="h-3 w-3 fill-current" /> <Tr>Default</Tr>
                </span>
              )}
            </div>
            <p className="mt-2 text-stone-600">
              {a.fullName}
              <br />
              {a.address}, {a.city} {a.postalCode}
              <br />
              {a.phone}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
              <button type="button" onClick={() => setEditing({ index: i, draft: a })} className="inline-flex items-center gap-1 text-heading underline cursor-pointer">
                <Pencil className="h-3 w-3" /> <Tr>Edit</Tr>
              </button>
              {!a.isDefault && (
                <button type="button" onClick={() => setDefault(i)} disabled={saving} className="text-stone-600 underline cursor-pointer">
                  <Tr>Make default</Tr>
                </button>
              )}
              <button type="button" onClick={() => remove(i)} disabled={saving} className="inline-flex items-center gap-1 text-rose-600 underline cursor-pointer">
                <Trash2 className="h-3 w-3" /> <Tr>Delete</Tr>
              </button>
            </div>
          </li>
        ))}
      </ul>

      {editing && (
        <form onSubmit={saveDraft} className="space-y-3 rounded-xl border border-gold-300 bg-gold-50 p-4">
          <p className="text-sm font-bold text-stone-800">{editing.index === -1 ? "New address" : "Edit address"}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input required value={editing.draft.label} onChange={(e) => patchDraft({ label: e.target.value })} className={accountInputClass} placeholder={tr("Label (Home, Office...)")} maxLength={30} />
            <input required value={editing.draft.fullName} onChange={(e) => patchDraft({ fullName: e.target.value })} className={accountInputClass} placeholder={tr("Full name")} maxLength={100} />
            <input required value={editing.draft.phone} onChange={(e) => patchDraft({ phone: e.target.value })} className={accountInputClass} placeholder={tr("Phone")} inputMode="tel" />
            <input required value={editing.draft.city} onChange={(e) => patchDraft({ city: e.target.value })} className={accountInputClass} placeholder={tr("City")} maxLength={60} />
            <input required value={editing.draft.address} onChange={(e) => patchDraft({ address: e.target.value })} className={`${accountInputClass} sm:col-span-2`} placeholder={tr("Street address, house number, area")} maxLength={300} />
            <input value={editing.draft.postalCode} onChange={(e) => patchDraft({ postalCode: e.target.value })} className={accountInputClass} placeholder={tr("Postal code (optional)")} maxLength={12} />
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-stone-700">
              <input type="checkbox" checked={editing.draft.isDefault} onChange={(e) => patchDraft({ isDefault: e.target.checked })} className="h-4 w-4 accent-primary" />
              <Tr>Use as my default address</Tr>
            </label>
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-60 cursor-pointer">
              {saving ? "Saving..." : "Save address"}
            </button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-stone-300 px-6 py-2.5 text-sm font-bold text-stone-700 hover:border-gold-500 cursor-pointer">
              <Tr>Cancel</Tr>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
