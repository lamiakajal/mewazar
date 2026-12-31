"use client";

import React, { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Link2, RefreshCw, Star, Trash2, Upload } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import { compressImage } from "@/lib/compress-image";
import { uploadImage } from "@/lib/upload-client";

const MAX_IMAGES = 8;
const MAX_SIDE = 1200;

interface ImageManagerProps {
  images: string[];
  onChange: (images: string[]) => void;
  /** Alt text per image URL, shown to screen readers and search engines. */
  alts?: Record<string, string>;
  onAltsChange?: (alts: Record<string, string>) => void;
  fallbackSlug?: string;
}

/** Add product images by uploading from the computer/phone gallery or by pasting a link. */
export default function ImageManager({ images, onChange, fallbackSlug, alts = {}, onAltsChange }: ImageManagerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [linkInput, setLinkInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number; pct: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceIndex = useRef<number>(-1);

  const room = MAX_IMAGES - images.length;

  const prepare = async (file: File) => {
    if (!file.type.startsWith("image/")) throw new Error(`${file.name} is not an image`);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(`${file.name}: only JPG, PNG or WebP photos are allowed`);
    return compressImage(file, MAX_SIDE);
  };

  const upload = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files).slice(0, room);
    if (list.length === 0) {
      setError(`You can add up to ${MAX_IMAGES} images`);
      return;
    }
    setBusy(true);
    setError("");
    const added: string[] = [];
    try {
      for (let n = 0; n < list.length; n++) {
        setProgress({ done: n, total: list.length, pct: 0 });
        const blob = await prepare(list[n]);
        const url = await uploadImage(blob, "products", (pct) => setProgress({ done: n, total: list.length, pct }));
        added.push(url);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      // Keep whatever uploaded successfully, even if a later file failed
      if (added.length) onChange([...images, ...added]);
      setBusy(false);
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const replace = async (file: File | undefined) => {
    const index = replaceIndex.current;
    if (!file || index < 0) return;
    setBusy(true);
    setError("");
    try {
      setProgress({ done: 0, total: 1, pct: 0 });
      const blob = await prepare(file);
      const url = await uploadImage(blob, "products", (pct) => setProgress({ done: 0, total: 1, pct }));
      const next = [...images];
      const old = next[index];
      next[index] = url;
      onChange(next);
      if (onAltsChange && alts[old]) {
        const { [old]: carried, ...rest } = alts;
        onAltsChange({ ...rest, [url]: carried });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      setProgress(null);
      if (replaceRef.current) replaceRef.current.value = "";
    }
  };

  const addLink = () => {
    const url = linkInput.trim();
    setError("");
    if (!/^(https:\/\/|\/)/.test(url)) {
      setError("Links must start with https:// (or / for a file in the public folder)");
      return;
    }
    if (images.includes(url)) {
      setError("This image is already added");
      return;
    }
    if (room <= 0) {
      setError(`You can add up to ${MAX_IMAGES} images`);
      return;
    }
    onChange([...images, url]);
    setLinkInput("");
  };

  const move = (index: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    [next[index], next[to]] = [next[to], next[index]];
    onChange(next);
  };

  const makeMain = (index: number) =>
    onChange([images[index], ...images.filter((_, i) => i !== index)]);

  return (
    <div className="space-y-4">
      {images.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((src, i) => (
            <li key={`${src}-${i}`} className="space-y-2">
              <div className="group relative aspect-square overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
              <ProductImage src={src} alt={alts[src] || `Product image ${i + 1}`} fallbackSlug={fallbackSlug} sizes="160px" />
              {i === 0 && (
                <span className="absolute left-2 top-2 rounded-full bg-gold-500 px-2 py-0.5 text-[10px] font-bold text-gold-ink">
                  Main
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-linear-to-t from-black/60 to-transparent p-2">
                {i > 0 && (
                  <button type="button" onClick={() => move(i, i - 1)} aria-label="Move image earlier"
                    className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-[#473f47] hover:text-gold-700 cursor-pointer">
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}
                {i < images.length - 1 && (
                  <button type="button" onClick={() => move(i, i + 1)} aria-label="Move image later"
                    className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-[#473f47] hover:text-gold-700 cursor-pointer">
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
                {i !== 0 && (
                  <button
                    type="button"
                    onClick={() => makeMain(i)}
                    aria-label="Make main image"
                    className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-[#473f47] hover:text-gold-700 cursor-pointer"
                  >
                    <Star className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    replaceIndex.current = i;
                    replaceRef.current?.click();
                  }}
                  disabled={busy}
                  aria-label="Replace image"
                  className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-[#473f47] hover:text-gold-700 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(images.filter((_, j) => j !== i))}
                  aria-label="Remove image"
                  className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-[#473f47] hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              </div>
              {onAltsChange && (
                <input
                  type="text"
                  value={alts[src] ?? ""}
                  onChange={(e) => onAltsChange({ ...alts, [src]: e.target.value.slice(0, 140) })}
                  aria-label={`Alt text for image ${i + 1}`}
                  placeholder="Describe this photo"
                  className="w-full rounded-lg border border-stone-300 bg-surface px-2.5 py-2 text-sm text-stone-800 placeholder:text-stone-500"
                />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid place-items-center rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 py-8 text-center text-sm text-stone-500">
          <ImagePlus className="mb-2 h-8 w-8 text-stone-500" />
          No images yet. The store will show an illustration until you add one.
        </div>
      )}

      <input
        ref={replaceRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => replace(e.target.files?.[0])}
      />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (!busy) upload(e.dataTransfer.files);
        }}
        className={`grid place-items-center gap-1 rounded-xl border-2 border-dashed px-4 py-5 text-center text-sm transition ${
          dragOver ? "border-primary bg-primary/10 text-stone-900" : "border-stone-300 text-stone-600"
        }`}
      >
        <Upload className="h-5 w-5" aria-hidden="true" />
        <span>Drag photos here, or use the buttons below. JPG, PNG or WebP, up to {MAX_IMAGES} images.</span>
      </div>
      {progress && (
        <div role="status" aria-live="polite" className="space-y-1">
          <div className="h-2 overflow-hidden rounded-full bg-stone-200">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.round(((progress.done + progress.pct / 100) / progress.total) * 100)}%` }} />
          </div>
          <p className="text-sm text-stone-600">
            Uploading photo {Math.min(progress.done + 1, progress.total)} of {progress.total} ({progress.pct}%)
          </p>
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          onChange={(e) => upload(e.target.files)}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy || room <= 0}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
        >
          <Upload className="h-4 w-4" />
          {busy ? "Uploading..." : "Upload from device"}
        </button>

        <div className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
            <input
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addLink();
                }
              }}
              placeholder="Or paste an image link (https://...)"
              className="w-full rounded-xl border border-stone-300 bg-stone-50 py-2.5 pl-9 pr-3 text-sm text-stone-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/40"
            />
          </div>
          <button
            type="button"
            onClick={addLink}
            className="rounded-full border-2 border-stone-300 px-4 text-sm font-bold text-stone-700 transition hover:border-gold-500 cursor-pointer"
          >
            Add
          </button>
        </div>
      </div>

      <p className="text-xs text-stone-500">
        JPG, PNG or WebP. Photos are resized automatically. The first image is the main one (up to {MAX_IMAGES}).
      </p>
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
