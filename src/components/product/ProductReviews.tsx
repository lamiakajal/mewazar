"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { CheckCircle2, ImagePlus, Star, X } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { compressImage } from "@/lib/compress-image";
import type { PublicReview } from "@/lib/reviews";
import Tr from "@/components/ui/Tr";
import { useLocale } from "@/i18n/useLocale";

const MAX_PHOTOS = 3;

const inputClass =
  "w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/40";

function Stars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  return (
    <div className="flex gap-0.5 text-gold-500" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${className} ${n <= Math.round(value) ? "fill-current" : "text-stone-300"}`} />
      ))}
    </div>
  );
}

/** Average rating and how many people gave each star count. */
function Summary({ reviews }: { reviews: PublicReview[] }) {
  const total = reviews.length;
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / total;

  return (
    <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-stone-200 bg-surface p-5">
      <div className="text-center">
        <p className="font-display text-5xl font-extrabold text-heading">{average.toFixed(1)}</p>
        <Stars value={average} className="mx-auto h-4 w-4" />
        <p className="mt-1 text-xs text-stone-500">
          {total} review{total === 1 ? "" : "s"}
        </p>
      </div>
      <ul className="min-w-48 flex-1 space-y-1.5">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = reviews.filter((r) => r.rating === star).length;
          return (
            <li key={star} className="flex items-center gap-2 text-xs text-stone-600">
              <span className="w-3 text-end font-bold">{star}</span>
              <Star className="h-3 w-3 fill-gold-500 text-gold-500" />
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200">
                <span className="block h-full rounded-full bg-gold-500" style={{ width: `${(count / total) * 100}%` }} />
              </span>
              <span className="w-6 text-end">{count}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Approved reviews for a product plus a form to add a new one (shown after approval). */
export default function ProductReviews({ productId, reviews, canReview }: { productId: string; reviews: PublicReview[]; canReview: boolean }) {
  const { tr } = useLocale();
  const { status } = useSession();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [website, setWebsite] = useState(""); // honeypot, must stay empty
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const signedIn = status === "authenticated";

  const addPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError("");
    const added: string[] = [];
    try {
      for (const file of Array.from(files).slice(0, MAX_PHOTOS - photos.length)) {
        if (!file.type.startsWith("image/")) throw new Error(`${file.name} is not a photo`);
        const blob = await compressImage(file, 1000);
        const body = new FormData();
        body.append("file", blob, "photo");
        const res = await fetch("/api/reviews/upload", { method: "POST", body });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Photo upload failed");
        added.push(data.url);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Photo upload failed");
    } finally {
      if (added.length) setPhotos((prev) => [...prev, ...added]);
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, name, city, rating, comment, images: photos, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not send your review");
      setDone(true);
      toast.success("Thank you for your review", "It will appear after our team approves it.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not send your review";
      setError(message);
      toast.error("Review not sent", message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8" aria-labelledby="reviews-heading">
      <h2 id="reviews-heading" className="font-display text-2xl font-extrabold text-heading sm:text-3xl">
        <Tr>Customer reviews</Tr>
      </h2>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-4">
          {reviews.length > 0 && <Summary reviews={reviews} />}

          {reviews.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-stone-300 bg-surface p-8 text-center text-stone-500"><Tr>No reviews yet. Be the first to share your experience.</Tr></p>
          ) : (
            reviews.map((r) => (
              <article key={r.id} className="rounded-2xl border border-stone-200 bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Stars value={r.rating} />
                  {r.verifiedBuyer && (
                    <span className="flex items-center gap-1 rounded-md bg-leaf-100 px-2 py-1 text-xs font-bold text-leaf-700">
                      <CheckCircle2 className="h-3 w-3" /> <Tr>Verified buyer</Tr>
                    </span>
                  )}
                </div>
                <p className="mt-3 text-[15px] leading-relaxed text-stone-700">{r.comment}</p>
                {r.images.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {r.images.map((src) => (
                      <li key={src}>
                        <a href={src} target="_blank" rel="noopener noreferrer" aria-label={tr("Open photo")}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={src} alt="Photo from the customer" loading="lazy" className="h-20 w-20 rounded-xl border border-stone-200 object-cover transition hover:scale-105" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-3 text-xs font-semibold text-stone-500">
                  {r.name}
                  {r.city ? `, ${r.city}` : ""} &middot; <span suppressHydrationWarning>{new Date(r.createdAt).toLocaleDateString("en-PK")}</span>
                </p>
              </article>
            ))
          )}
        </div>

        {canReview && (
          <div className="rounded-2xl border border-stone-200 bg-surface p-5 shadow-soft lg:self-start">
            <h3 className="font-display text-lg font-bold text-stone-900"><Tr>Write a review</Tr></h3>
            {done ? (
              <p className="mt-4 rounded-xl bg-leaf-50 p-4 text-sm font-semibold text-leaf-700"><Tr>Thank you! Your review will appear once our team approves it.</Tr></p>
            ) : (
              <form onSubmit={submit} className="mt-4 space-y-3">
                <div role="radiogroup" aria-label={tr("Rating")} className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="cursor-pointer transition hover:scale-110">
                      <Star className={`h-7 w-7 ${n <= rating ? "fill-gold-500 text-gold-500" : "text-stone-300"}`} />
                    </button>
                  ))}
                </div>
                <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder={tr("Your name")} maxLength={60} />
                <input value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} placeholder={tr("City (optional)")} maxLength={60} />
                <textarea required rows={4} value={comment} onChange={(e) => setComment(e.target.value)} className={inputClass} placeholder={tr("How was the product? Taste, freshness, packing...")} minLength={10} maxLength={1000} />

                <div>
                  {photos.length > 0 && (
                    <ul className="mb-2 flex flex-wrap gap-2">
                      {photos.map((src) => (
                        <li key={src} className="relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={src} alt="Your photo" className="h-16 w-16 rounded-xl border border-stone-200 object-cover" />
                          <button type="button" onClick={() => setPhotos((prev) => prev.filter((p) => p !== src))} aria-label={tr("Remove photo")} className="absolute -end-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-stone-800 text-white cursor-pointer">
                            <X className="h-3 w-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {signedIn ? (
                    <>
                      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => addPhotos(e.target.files)} />
                      <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading || photos.length >= MAX_PHOTOS} className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 transition hover:border-gold-500 disabled:opacity-50 cursor-pointer">
                        <ImagePlus className="h-4 w-4" />
                        {uploading ? "Uploading..." : photos.length ? `Add more photos (${photos.length}/${MAX_PHOTOS})` : "Add photos (optional)"}
                      </button>
                    </>
                  ) : (
                    <p className="text-xs text-stone-500">
                      <Link href="/login" className="font-bold text-heading underline underline-offset-2">
                        <Tr>Sign in</Tr>
                      </Link>{" "}
                      to add photos to your review.
                    </p>
                  )}
                </div>

                <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" aria-hidden="true" name="website" />
                {error && <p role="alert" className="text-sm font-semibold text-rose-600"><Tr>{error}</Tr></p>}
                <button type="submit" disabled={busy || uploading} className="w-full rounded-full bg-primary py-3 text-sm font-bold text-white transition hover:bg-primary-hover disabled:opacity-60 cursor-pointer">
                  {busy ? "Sending..." : "Submit review"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
