// Emails a finished photo strip to a guest and saves their email with the photo.
// Settings (Netlify > Site configuration > Environment variables):
//   BOOTH_KEY   any phrase you choose; type the same phrase once on the iPad (Gallery > Email setup)
//   Outlook / Microsoft 365 (recommended): MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET
//   or Gmail / Brevo / other SMTP: SENDER (the From address), SMTP_PASS, plus optional
//               SMTP_USER (login, if different from SENDER), SMTP_HOST (default smtp.gmail.com), SMTP_PORT (default 465)
//   Optional:   REPLY_TO (default shill@bouldermountaincc.com), FROM_NAME (default Boulder Mountain)
//   Secrets live only in Netlify's settings, never in this file.
import { getStore } from "@netlify/blobs";
import nodemailer from "nodemailer";

const env = (k, d = "") => process.env[k] || d;
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const useGraph = () => Boolean(env("MS_TENANT_ID") && env("MS_CLIENT_ID") && env("MS_CLIENT_SECRET"));

// Send through Microsoft Graph as the Outlook mailbox (app-only, client credentials).
async function sendViaGraph({ sender, to, subject, html, img }) {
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
      attachments: [{ "@odata.type": "#microsoft.graph.fileAttachment", name: "Christmas at Boulder Mountain.jpg",
        contentType: "image/jpeg", contentBytes: img.toString("base64"), isInline: true, contentId: "strip" }],
    } }),
  });
  if (r.status !== 202) { const e = await r.json().catch(() => ({})); throw new Error("Outlook send failed: " + (e.error?.message || r.status)); }
}

export default async (req) => {
  const ready = Boolean((useGraph() || env("SMTP_PASS")) && env("BOOTH_KEY"));
  if (req.method === "GET") return json({ ok: true, email: ready });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!ready) return json({ error: "Email is not set up on the site yet." }, 503);
  if (req.headers.get("x-booth-key") !== env("BOOTH_KEY")) return json({ error: "The booth key on this iPad does not match." }, 401);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  if (body.test) return json({ ok: true });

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
  const replyTo = env("REPLY_TO", "shill@bouldermountaincc.com");
  const subject = "Your photo strip from Christmas at Boulder Mountain";
  const html = `<div style="font-family:Arial,sans-serif;background:#2a0609;padding:32px;text-align:center;color:#f7eedc">
        <p style="margin:0;color:#efcf86;letter-spacing:4px;font-size:13px">CHRISTMAS AT BOULDER MOUNTAIN</p>
        <h1 style="font-weight:normal;margin:12px 0 20px;font-size:26px">Merry Christmas!</h1>
        <img src="cid:strip" alt="Your photo strip" style="width:260px;max-width:80%;border:2px solid #c9a24f">
        <p style="margin:22px 0 6px">Your photo strip is attached.</p>
        <p style="margin:0"><a href="${photoUrl}" style="color:#efcf86">Open your photo strip</a></p>
        <p style="margin:24px 0 0;font-size:14px;color:#d8c9ad">We're so glad you were with us.</p></div>`;
  try {
    if (useGraph()) await sendViaGraph({ sender: user, to: email, subject, html, img });
    else {
      const tx = nodemailer.createTransport({
        host: env("SMTP_HOST", "smtp.gmail.com"), port: Number(env("SMTP_PORT", "465")),
        secure: Number(env("SMTP_PORT", "465")) === 465, auth: { user: env("SMTP_USER", user), pass: env("SMTP_PASS") },
      });
      await tx.sendMail({
        from: { name: env("FROM_NAME", "Boulder Mountain"), address: user }, to: email, replyTo, subject, html,
        text: `Merry Christmas from Boulder Mountain!\n\nYour photo strip is attached. You can also open it here:\n${photoUrl}\n\nWe're so glad you were with us.`,
        attachments: [{ filename: "Christmas at Boulder Mountain.jpg", content: img, contentType: "image/jpeg", cid: "strip" }],
      });
    }
  } catch (e) {
    console.error(e);
    return json({ error: "The email could not be sent. Please try again." }, 502);
  }
  await getStore("guests").setJSON(id, { id, email, at, photoUrl, updates: Boolean(body.updates), sent: true });
  return json({ ok: true });
};
