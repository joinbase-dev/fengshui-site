// The booking form's rules, shared by the form (to show errors as people type) and the
// server (which never trusts the browser).

export type BookingFormValues = {
  packageId: string;
  start: string;
  name: string;
  phone: string;
  lineId: string;
  email: string;
  address: string;
  note: string;
};

export type BookingField = "name" | "phone" | "lineId" | "email" | "address" | "consent";

const limits = { name: 120, phone: 20, lineId: 60, email: 120, address: 400, note: 1000 } as const;

// Thai phone numbers: 9 digits for landlines, 10 for mobiles, with or without spaces,
// dashes or a +66 prefix.
export function normalisePhone(value: string): string {
  return value.replace(/[\s-]/g, "").replace(/^\+66/, "0");
}

export function fieldErrors(values: Omit<BookingFormValues, "packageId" | "start">, options: { onsite: boolean }): BookingField[] {
  const errors: BookingField[] = [];
  if (!values.name.trim()) errors.push("name");
  if (!/^0\d{8,9}$/.test(normalisePhone(values.phone))) errors.push("phone");
  if (!values.lineId.trim()) errors.push("lineId");
  if (values.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.push("email");
  if (options.onsite && !values.address.trim()) errors.push("address");
  return errors;
}

type Parsed =
  | { ok: true; spam: boolean; values: BookingFormValues }
  | { ok: false; fields: string[] };

function text(source: Record<string, unknown>, key: keyof typeof limits | "packageId" | "start" | "website"): string {
  const value = source[key];
  if (typeof value !== "string") return "";
  const limit = key in limits ? limits[key as keyof typeof limits] : 100;
  return value.trim().slice(0, limit);
}

export function parseBookingForm(body: unknown): Parsed {
  if (typeof body !== "object" || body === null) return { ok: false, fields: [] };
  const source = body as Record<string, unknown>;
  const values: BookingFormValues = {
    packageId: text(source, "packageId"),
    start: text(source, "start"),
    name: text(source, "name"),
    phone: normalisePhone(text(source, "phone")),
    lineId: text(source, "lineId"),
    email: text(source, "email"),
    address: text(source, "address"),
    note: text(source, "note"),
  };
  // The address is checked once the package is known (only on-site packages need it).
  const fields = fieldErrors(values, { onsite: false });
  if (source.consent !== true) fields.push("consent");
  if (fields.length > 0) return { ok: false, fields };
  return { ok: true, spam: text(source, "website") !== "", values };
}
