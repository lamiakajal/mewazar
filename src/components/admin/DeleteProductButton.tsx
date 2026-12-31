"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";

export default function DeleteProductButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const confirm = useConfirm();
  const toast = useToast();

  const remove = async () => {
    if (!(await confirm({ title: `Delete "${name}"?`, message: 'This cannot be undone. Tip: use "Hidden" in the editor to hide a product without deleting it.', confirmLabel: "Delete", danger: true }))) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Could not delete the product.");
      }
      router.refresh();
    } catch (e) {
      toast.error("Could not delete the product", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={remove}
      disabled={busy}
      aria-label={`Delete ${name}`}
      className="rounded-lg p-2 text-stone-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 cursor-pointer"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
