/**
 * Browser-side image upload used by the admin panel.
 * If Cloudinary is configured the photo goes straight to Cloudinary with a one-time signature from our server;
 * otherwise it falls back to the built-in upload route, so the admin keeps working either way.
 */
export type UploadKind = "products" | "categories" | "content";

let cloudinaryReady: boolean | null = null;

async function isCloudinaryReady() {
  if (cloudinaryReady !== null) return cloudinaryReady;
  try {
    const res = await fetch("/api/admin/cloudinary/sign");
    cloudinaryReady = res.ok ? !!(await res.json()).configured : false;
  } catch {
    cloudinaryReady = false;
  }
  return cloudinaryReady;
}

function xhrPost(url: string, body: FormData, onProgress?: (pct: number) => void): Promise<{ status: number; json: Record<string, unknown> }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let json: Record<string, unknown> = {};
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        // non-JSON error page
      }
      resolve({ status: xhr.status, json });
    };
    xhr.onerror = () => reject(new Error("Network error. Check your connection and try again."));
    xhr.send(body);
  });
}

export async function uploadImage(blob: Blob, kind: UploadKind, onProgress?: (pct: number) => void): Promise<string> {
  if (await isCloudinaryReady()) {
    const signRes = await fetch("/api/admin/cloudinary/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind }),
    });
    const sig = await signRes.json().catch(() => ({}));
    if (!signRes.ok) throw new Error(sig.error || "Could not start the upload");

    const body = new FormData();
    body.append("file", blob, "upload");
    body.append("api_key", sig.apiKey);
    body.append("timestamp", String(sig.timestamp));
    body.append("folder", sig.folder);
    body.append("allowed_formats", sig.allowedFormats);
    body.append("signature", sig.signature);
    const { status, json } = await xhrPost(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, body, onProgress);
    if (status < 200 || status >= 300 || typeof json.secure_url !== "string") {
      const msg = (json.error as { message?: string } | undefined)?.message;
      throw new Error(msg || "Cloudinary rejected the upload");
    }
    return json.secure_url;
  }

  const body = new FormData();
  body.append("file", blob, "upload");
  const { status, json } = await xhrPost("/api/admin/upload", body, onProgress);
  if (status < 200 || status >= 300 || typeof json.url !== "string") throw new Error((json.error as string) || "Upload failed");
  return json.url;
}
