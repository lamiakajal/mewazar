"use client";

import React, { useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { Camera, Lock } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { compressImage } from "@/lib/compress-image";
import { accountInputClass, type AccountData } from "@/components/account/types";
import Tr from "@/components/ui/Tr";
import { useLocale } from "@/i18n/useLocale";

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-stone-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-stone-500">{hint}</span>}
    </label>
  );
}

/** Name, phone, gender, date of birth and profile photo. */
export default function ProfileForm({ account, onSaved }: { account: AccountData; onSaved: (a: AccountData) => void }) {
  const { tr } = useLocale();
  const { update } = useSession();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(account.name);
  const [phone, setPhone] = useState(account.phone);
  const [gender, setGender] = useState(account.gender);
  const [dob, setDob] = useState(account.dateOfBirth);
  const [image, setImage] = useState(account.image);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      if (!file.type.startsWith("image/")) throw new Error("Please choose a photo");
      const blob = await compressImage(file, 400);
      const body = new FormData();
      body.append("file", blob, "avatar");
      const res = await fetch("/api/account/avatar", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setImage(data.url);
      toast.info("Photo ready", "Press Save changes to keep it.");
    } catch (e) {
      toast.error("Photo not uploaded", e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: { name, phone, gender, dateOfBirth: dob }, image }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save");
      onSaved(data.account);
      await update(); // refresh the name and photo shown in the header
      toast.success("Profile saved", "Your details are up to date.");
    } catch (err) {
      toast.error("Could not save", err instanceof Error ? err.message : "Please try again");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-5 rounded-2xl border border-stone-200 bg-surface p-5 shadow-soft">
      <h2 className="font-display text-lg font-bold text-stone-900"><Tr>Profile</Tr></h2>

      <div className="flex items-center gap-4">
        <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} aria-label={tr("Change profile photo")} className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-primary text-2xl font-extrabold text-white cursor-pointer">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            <span className="grid h-full w-full place-items-center">{name.charAt(0).toUpperCase() || "U"}</span>
          )}
          <span className="absolute inset-0 grid place-items-center bg-black/45 text-white opacity-0 transition group-hover:opacity-100">
            <Camera className="h-6 w-6" />
          </span>
        </button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => uploadPhoto(e.target.files?.[0])} />
        <div className="text-sm text-stone-600">
          <p className="font-bold text-stone-800">{uploading ? "Uploading..." : "Profile photo"}</p>
          <p className="text-xs"><Tr>Tap the photo to choose a new one (JPG, PNG or WebP).</Tr></p>
          {image && (
            <button type="button" onClick={() => setImage("")} className="mt-1 text-xs font-bold text-stone-500 underline cursor-pointer">
              <Tr>Remove photo</Tr>
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">
          <input required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={accountInputClass} />
        </Field>
        <Field label="Phone number" hint="Used to prefill checkout">
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className={accountInputClass} inputMode="tel" placeholder="03xx xxxxxxx" />
        </Field>
        <Field label="Gender">
          <select value={gender} onChange={(e) => setGender(e.target.value as AccountData["gender"])} className={accountInputClass}>
            <option value="">{tr("Prefer not to say")}</option>
            <option value="male">{tr("Male")}</option>
            <option value="female">{tr("Female")}</option>
            <option value="other">{tr("Other")}</option>
          </select>
        </Field>
        <Field label="Date of birth">
          <input type="date" value={dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDob(e.target.value)} className={accountInputClass} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Email">
            <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-100 px-3.5 py-2.5 text-sm text-stone-600">
              <Lock className="h-4 w-4 shrink-0 text-stone-400" />
              <span className="truncate">{account.email}</span>
            </div>
          </Field>
          <p className="mt-1 text-[11px] text-stone-500">
            Your email is your sign-in identity{account.provider !== "credentials" ? ` (linked to ${account.provider})` : ""}, so it cannot be edited here. To use a different email, contact us and we will help.
          </p>
        </div>
      </div>

      <button type="submit" disabled={saving || uploading} className="rounded-full bg-primary px-7 py-3 text-sm font-bold text-white transition hover:bg-primary-hover disabled:opacity-60 cursor-pointer">
        {saving ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}
