// Emails a finished photo strip to a guest and saves their email with the photo.
// Settings (Netlify > Site configuration > Environment variables):
//   BOOTH_KEY   any phrase you choose; staff type it in Settings to download the guest email list
//   Outlook / Microsoft 365 (recommended): MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET
//   or Gmail / Brevo / other SMTP: SENDER (the From address), SMTP_PASS, plus optional
//               SMTP_USER (login, if different from SENDER), SMTP_HOST (default smtp.gmail.com), SMTP_PORT (default 465)
//   Optional:   REPLY_TO (default shill@bouldermountaincc.com), FROM_NAME (default Boulder Mountain)
//   Secrets live only in Netlify's settings, never in this file.
import { getStore } from "@netlify/blobs";
import nodemailer from "nodemailer";
import { buildEmail } from "../lib/email.mjs";
import { HEADER_PNG_B64 } from "../lib/email-header.mjs";

const env = (k, d = "") => process.env[k] || d;
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const useGraph = () => Boolean(env("MS_TENANT_ID") && env("MS_CLIENT_ID") && env("MS_CLIENT_SECRET"));

// Send through Microsoft Graph as the Outlook mailbox (app-only, client credentials).
async function sendViaGraph({ sender, to, subject, html, img }) {
  const inline = (name, type, b64, cid) => ({ "@odata.type": "#microsoft.graph.fileAttachment", name, contentType: type, contentBytes: b64, isInline: true, contentId: cid });
  const tok = await fetch(`https://login.microsoftonline.com/${env("MS_TENANT_ID")}/oauth2/v2.0/token`, {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env("MS_CLIENT_ID"), client_secret: env("MS_CLIENT_SECRET"),
      scope: "https://graph.microsoft.com/.default", grant_type: "client_credentials" }),
  });
  const t = await tok.json().catch(() => ({}));
  if (!tok.ok || !t.access_token) throw new Error("Outlook sign-in failed: " + (t.error_description || tok.status));
  const r = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(sender)}/sendMail`, {
    method: "POST", headers: { Authorization: `Bearer ${t.access_token}`, "content-type": "application/json" },
    body: JSON.stringify({ saveToSentItems: true, message: {
      subject, body: { contentType: "HTML", content: html },
      toRecipients: [{ emailAddress: { address: to } }], replyTo: [{ emailAddress: { address: env("REPLY_TO", sender) } }],
      attachments: [inline("Christmas at Boulder Mountain.jpg", "image/jpeg", img.toString("base64"), "bm-photo"),
        inline("christmas-at-boulder-mountain.png", "image/png", HEADER_PNG_B64, "bm-header")],
    } }),
  });
  if (r.status !== 202) { const e = await r.json().catch(() => ({})); throw new Error("Outlook send failed: " + (e.error?.message || r.status)); }
}

export default async (req) => {
  const ready = Boolean(useGraph() || env("SMTP_PASS"));
  if (req.method === "GET") return json({ ok: true, email: ready });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!ready) return json({ error: "Email is not set up on the site yet." }, 503);
  // Only the booth's own page may send, and only so many per hour and per day (keeps the mailbox from being misused).
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin) return json({ error: "Not allowed." }, 403);
  const limits = getStore("limits"), now = new Date();
  const ip = req.headers.get("x-nf-client-connection-ip") || req.headers.get("x-forwarded-for") || "unknown";
  const hourKey = `ip-${ip.replace(/[^0-9a-fA-F.:]/g, "")}-${now.toISOString().slice(0, 13)}`, dayKey = `day-${now.toISOString().slice(0, 10)}`;
  const [perHour, perDay] = await Promise.all([limits.get(hourKey, { type: "json" }), limits.get(dayKey, { type: "json" })]);
  if ((perHour || 0) >= Number(env("MAX_PER_HOUR", "150"))) return json({ error: "Lots of photos right now! Please wait a few minutes and try again." }, 429);
  if ((perDay || 0) >= Number(env("MAX_PER_DAY", "450"))) return json({ error: "We've reached today's email limit. Please save the photo to this iPad instead." }, 429);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  if (body.test) return json({ ok: true });
  await Promise.all([limits.setJSON(hourKey, (perHour || 0) + 1), limits.setJSON(dayKey, (perDay || 0) + 1)]);

  const email = String(body.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 200) return json({ error: "That email address doesn't look right." }, 400);
  const img = Buffer.from(String(body.image || "").split(",").pop(), "base64");
  if (img.length < 1000) return json({ error: "The photo was missing." }, 400);
  if (img.length > 4_500_000) return json({ error: "The photo is too large." }, 413);

  // save the photo and the guest record together
  const id = crypto.randomUUID(), at = new Date().toISOString();
  const photoUrl = `${new URL(req.url).origin}/.netlify/functions/strip?id=${id}`;
  await getStore("strips").set(id, img, { metadata: { at } });
  await getStore("guests").setJSON(id, { id, email, at, photoUrl, updates: Boolean(body.updates), sent: false });

  const user = env("SENDER", env("SMTP_USER", "shill@bouldermountaincc.com"));
  const replyTo = env("REPLY_TO", user);
  const { subject, text, html } = buildEmail();
  try {
    if (useGraph()) await sendViaGraph({ sender: user, to: email, subject, html, img });
    else {
      const tx = nodemailer.createTransport({
        host: env("SMTP_HOST", "smtp.gmail.com"), port: Number(env("SMTP_PORT", "465")),
        secure: Number(env("SMTP_PORT", "465")) === 465, auth: { user: env("SMTP_USER", user), pass: env("SMTP_PASS") },
      });
      await tx.sendMail({
        from: { name: env("FROM_NAME", "Boulder Mountain"), address: user }, to: email, replyTo, subject, html, text,
        headers: { "List-Unsubscribe": `<mailto:${user}?subject=unsubscribe>` },
        attachments: [
          { filename: "Christmas at Boulder Mountain.jpg", content: img, contentType: "image/jpeg", cid: "bm-photo" },
          { filename: "christmas-at-boulder-mountain.png", content: Buffer.from(HEADER_PNG_B64, "base64"), contentType: "image/png", cid: "bm-header", contentDisposition: "inline" },
        ],
      });
    }
  } catch (e) {
    console.error(e);
    return json({ error: "The email could not be sent. Please try again." }, 502);
  }
  await getStore("guests").setJSON(id, { id, email, at, photoUrl, updates: Boolean(body.updates), sent: true });
  return json({ ok: true });
};
