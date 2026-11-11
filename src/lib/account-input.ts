/** Validation for the "My account" forms. Everything the browser sends is cleaned here. */
export interface AddressInput {
  label: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
}

export interface ProfileInput {
  name: string;
  phone: string;
  gender: "male" | "female" | "other" | "";
  dateOfBirth: Date | null;
}

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const PHONE = /^[+\d][\d\s-]{8,18}$/;

export function sanitizeProfile(body: unknown): Result<ProfileInput> {
  if (!body || typeof body !== "object") return { ok: false, error: "Invalid data" };
  const b = body as Record<string, unknown>;

  const name = str(b.name, 80);
  if (name.length < 2) return { ok: false, error: "Please enter your name" };

  const phone = str(b.phone, 20);
  if (phone && !PHONE.test(phone)) return { ok: false, error: "Please enter a valid phone number" };

  const gender = b.gender === "male" || b.gender === "female" || b.gender === "other" ? b.gender : "";

  let dateOfBirth: Date | null = null;
  const rawDob = str(b.dateOfBirth, 10);
  if (rawDob) {
    const d = new Date(`${rawDob}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDob) || Number.isNaN(d.getTime()) || d.getTime() > Date.now() || d.getUTCFullYear() < 1900) {
      return { ok: false, error: "Please enter a valid date of birth" };
    }
    dateOfBirth = d;
  }

  return { ok: true, data: { name, phone, gender, dateOfBirth } };
}

export function sanitizeAddresses(body: unknown): Result<AddressInput[]> {
  const raw = Array.isArray(body) ? (body as Record<string, unknown>[]) : [];
  if (raw.length > 5) return { ok: false, error: "You can save up to 5 addresses" };

  const list: AddressInput[] = [];
  for (const a of raw) {
    const item: AddressInput = {
      label: str(a.label, 30) || "Home",
      fullName: str(a.fullName, 100),
      phone: str(a.phone, 20),
      address: str(a.address, 300),
      city: str(a.city, 60),
      postalCode: str(a.postalCode, 12),
      isDefault: !!a.isDefault,
    };
    if (!item.fullName || !item.address || !item.city) return { ok: false, error: "Each address needs a name, street address and city" };
    if (!PHONE.test(item.phone)) return { ok: false, error: "Each address needs a valid phone number" };
    list.push(item);
  }

  // Exactly one default when there is at least one address
  if (list.length > 0) {
    const first = list.findIndex((x) => x.isDefault);
    list.forEach((x, i) => (x.isDefault = i === (first === -1 ? 0 : first)));
  }
  return { ok: true, data: list };
}
