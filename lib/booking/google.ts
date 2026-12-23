import "server-only";
import { createSign } from "node:crypto";
import { bookingTimeZone } from "@/content/booking";
import type { Interval } from "@/lib/booking/schedule";

// The club's Google Calendar and Google Sheet, reached with a Google Cloud service
// account through Google's REST APIs (no SDK: three calls do not justify one).
// Setup steps are in docs/booking.md.

type GoogleConfig = {
  clientEmail: string;
  privateKey: string;
  calendarId: string;
  sheetId?: string;
};

export function googleConfig(): GoogleConfig | undefined {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  // Vercel keeps the key's line breaks as "\n" when it is pasted on one line.
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const calendarId = process.env.BOOKING_CALENDAR_ID;
  if (!clientEmail || !privateKey || !calendarId) return undefined;
  return { clientEmail, privateKey, calendarId, sheetId: process.env.BOOKING_SHEET_ID || undefined };
}

const scopes = ["https://www.googleapis.com/auth/calendar.events", "https://www.googleapis.com/auth/calendar.readonly", "https://www.googleapis.com/auth/spreadsheets"];

let cachedToken: { value: string; expires: number } | undefined;

function base64Url(value: string | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

async function accessToken(config: GoogleConfig): Promise<string> {
  if (cachedToken && cachedToken.expires > Date.now() + 60_000) return cachedToken.value;
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64Url(
    JSON.stringify({
      iss: config.clientEmail,
      scope: scopes.join(" "),
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signature = createSign("RSA-SHA256").update(`${header}.${claims}`).sign(config.privateKey);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claims}.${base64Url(signature)}`,
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Google sign-in failed: ${response.status} ${await response.text()}`);
  const body = (await response.json()) as { access_token: string; expires_in: number };
  cachedToken = { value: body.access_token, expires: Date.now() + body.expires_in * 1000 };
  return body.access_token;
}

async function googleFetch<T>(config: GoogleConfig, url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken(config)}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Google API ${new URL(url).pathname} failed: ${response.status} ${await response.text()}`);
  return (await response.json()) as T;
}

// Every busy time in the calendar between two instants: appointments, holds waiting for
// payment, and anything the club blocks by hand (holidays, trips).
export async function calendarBusy(config: GoogleConfig, range: Interval): Promise<Interval[]> {
  type FreeBusy = { calendars: Record<string, { busy: { start: string; end: string }[]; errors?: unknown[] }> };
  const result = await googleFetch<FreeBusy>(config, "https://www.googleapis.com/calendar/v3/freeBusy", {
    timeMin: range.start.toISOString(),
    timeMax: range.end.toISOString(),
    timeZone: bookingTimeZone,
    items: [{ id: config.calendarId }],
  });
  const calendar = result.calendars[config.calendarId];
  if (!calendar || calendar.errors?.length) throw new Error(`Calendar not readable: ${JSON.stringify(calendar?.errors)}`);
  return calendar.busy.map((busy) => ({ start: new Date(busy.start), end: new Date(busy.end) }));
}

// Google Calendar's "Banana" yellow: a hold waiting for payment. The club confirms a
// booking by renaming the event and changing its colour, or deletes it to free the slot.
const pendingColorId = "5";

export async function insertCalendarEvent(
  config: GoogleConfig,
  event: { summary: string; description: string; location?: string; interval: Interval },
): Promise<string> {
  const created = await googleFetch<{ id: string }>(
    config,
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(config.calendarId)}/events`,
    {
      summary: event.summary,
      description: event.description,
      location: event.location,
      colorId: pendingColorId,
      start: { dateTime: event.interval.start.toISOString(), timeZone: bookingTimeZone },
      end: { dateTime: event.interval.end.toISOString(), timeZone: bookingTimeZone },
    },
  );
  return created.id;
}

// One row at the foot of the sheet's first tab.
export async function appendSheetRow(config: GoogleConfig, row: readonly string[]): Promise<void> {
  if (!config.sheetId) return;
  await googleFetch(
    config,
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(config.sheetId)}/values/A1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { values: [row] },
  );
}
