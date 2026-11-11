export interface SavedAddress {
  label: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
}

export interface AccountData {
  name: string;
  email: string;
  phone: string;
  gender: "male" | "female" | "other" | "";
  dateOfBirth: string;
  image: string;
  provider: string;
  hasPassword: boolean;
  coinBalance: number;
  memberSince: string;
  addresses: SavedAddress[];
}

export const accountInputClass =
  "w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-800 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/40";
