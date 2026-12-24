// Staff only: downloads every guest email with a link to their photo strip, as a CSV file.
import { getStore } from "@netlify/blobs";

const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
export default async (req) => {
  const key = req.headers.get("x-booth-key") || new URL(req.url).searchParams.get("key");
  if (!process.env.BOOTH_KEY || key !== process.env.BOOTH_KEY) return new Response("Not allowed", { status: 401 });
  const store = getStore("guests");
  const { blobs } = await store.list();
  const rows = (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })))).filter(Boolean)
    .sort((a, b) => a.at.localeCompare(b.at));
  if (new URL(req.url).searchParams.get("format") === "json")
    return Response.json(rows.map((r) => ({ email: r.email, at: r.at, photoUrl: r.photoUrl, sent: !!r.sent, updates: !!r.updates })),
      { headers: { "cache-control": "no-store" } });
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/Phoenix", dateStyle: "short", timeStyle: "short" });
  const csv = [["Email", "Date and time", "Photo link", "Wants updates", "Email sent"].map(cell).join(","),
    ...rows.map((r) => [r.email, fmt.format(new Date(r.at)), r.photoUrl, r.updates ? "Yes" : "No", r.sent ? "Yes" : "No"].map(cell).join(","))].join("\r\n");
  return new Response("\ufeff" + csv, { headers: { "content-type": "text/csv; charset=utf-8",
    "content-disposition": 'attachment; filename="Christmas at Boulder Mountain guest emails.csv"' } });
};
