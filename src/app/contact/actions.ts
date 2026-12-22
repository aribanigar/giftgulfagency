"use server";

import { buildLead, isLeadsStoreConfigured, persistLead, type NewLead } from "@/lib/leads";
import { ADMIN_NOTIFY_EMAIL, sendEmail } from "@/lib/email/send";
import { QUICK_QUOTE_CITIES } from "@/lib/quick-quote";
import { rateLimit } from "@/lib/rate-limit";

export type ContactResult =
  | { ok: true; ref: string; emailedCustomer: boolean }
  | { ok: false; error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Only same-site paths are kept as a lead's source page. */
function sourcePath(raw: string) {
  return raw.startsWith("/") && !raw.startsWith("//") ? raw : "";
}

const CITIES = [
  "Dubai",
  "Abu Dhabi",
  "Sharjah",
  "Other UAE emirate",
  "Doha",
  "Other Qatar location",
];

export async function submitContactAction(
  _prev: ContactResult | null,
  formData: FormData,
): Promise<ContactResult> {
  // Honeypot: real visitors never see or fill this field.
  if (String(formData.get("website") ?? "").trim()) {
    return { ok: true, ref: "GG-000000-0000", emailedCustomer: false };
  }

  const f = (name: string, max = 200) =>
    String(formData.get(name) ?? "").trim().slice(0, max);

  const data = {
    name: f("name", 100),
    company: f("company", 120),
    email: f("email", 160).toLowerCase(),
    phone: f("phone", 30),
    service: f("service", 60),
    city: f("city", 60),
    item: f("item", 160),
    quantity: f("quantity", 60),
    size: f("size", 200),
    budget: f("budget", 60),
    deadline: f("deadline", 20),
    installation: f("installation", 60),
    artwork: f("artwork", 60),
    contactMethod: f("contactMethod", 30),
    message: f("message", 3000),
    source: sourcePath(f("source", 200)) || "/contact",
  };

  if (!data.name) return { ok: false, error: "Please enter your name." };
  if (!EMAIL_RE.test(data.email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (data.phone.replace(/\D/g, "").length < 7) {
    return {
      ok: false,
      error: "Please enter a phone number we can reach you on, with country code.",
    };
  }
  if (!data.service) return { ok: false, error: "Please choose a service." };
  if (!CITIES.includes(data.city)) {
    return { ok: false, error: "Please choose where the work is needed." };
  }
  if (!data.item) {
    return { ok: false, error: "Please tell us what you need, for example \"roll-up banners\"." };
  }
  if (!data.quantity) return { ok: false, error: "Please enter the quantity." };
  if (data.message.length < 10) {
    return {
      ok: false,
      error: "Please add a few details about the job so we can quote accurately.",
    };
  }

  return saveAndNotify(data);
}

const esc = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Email the enquiry to the team inbox (ADMIN_NOTIFY_EMAIL) and, when Redis is
 * configured, save it as a lead too. It counts as received if either worked.
 */
async function saveAndNotify(data: NewLead): Promise<ContactResult> {
  if (!(await rateLimit("enquiry", 6, 60 * 60))) {
    return {
      ok: false,
      error: "We've received several enquiries from you already. Please email or call us directly.",
    };
  }
  const lead = buildLead(data);

  const rows: [string, string][] = [
    ["Reference", lead.ref],
    ["Name", data.name],
    ["Company", data.company],
    ["Email", data.email],
    ["Phone / WhatsApp", data.phone],
    ["Service", data.service],
    ["Location", data.city],
    ["What they need", data.item],
    ["Quantity", data.quantity],
    ["Size / specs", data.size],
    ["Budget", data.budget],
    ["Needed by", data.deadline],
    ["Installation", data.installation],
    ["Artwork", data.artwork],
    ["Contact by", data.contactMethod],
    ["Sent from page", data.source ?? ""],
  ];
  const table = rows
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#666;vertical-align:top">${esc(k)}</td><td style="padding:6px 0"><b>${esc(v)}</b></td></tr>`,
    )
    .join("");
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111">
<h2 style="margin:0 0 12px">New website enquiry</h2>
<table style="border-collapse:collapse">${table}</table>
${data.message ? `<p style="margin:16px 0 4px;color:#666">Project details</p><p style="white-space:pre-wrap;margin:0">${esc(data.message)}</p>` : ""}
<p style="margin-top:20px;color:#888;font-size:12px">Reply to this email to answer ${esc(data.name)} directly.</p>
</div>`;

  const sent = await sendEmail({
    to: ADMIN_NOTIFY_EMAIL,
    subject: `New enquiry ${lead.ref}: ${data.item || data.service} from ${data.name}`,
    html,
    replyTo: data.email,
  });

  if (!sent.ok) console.error("[enquiry email failed]", lead.ref, sent.error);
  lead.emails = [
    {
      kind: "enquiry-admin",
      to: ADMIN_NOTIFY_EMAIL,
      at: new Date().toISOString(),
      ok: sent.ok,
      ...(sent.ok ? {} : { error: sent.error }),
    },
  ];

  let saved = false;
  if (isLeadsStoreConfigured()) {
    try {
      await persistLead(lead);
      saved = true;
    } catch (err) {
      console.error("[lead save failed]", lead.ref, err);
    }
  }

  if (!sent.ok && !saved) {
    return {
      ok: false,
      error:
        "We couldn't submit this form right now. Please email or call us directly using the details on this page.",
    };
  }

  return { ok: true, ref: lead.ref, emailedCustomer: false };
}


/** Short sidebar form: fewer required fields, same lead store and emails. */
export async function submitQuickQuoteAction(
  _prev: ContactResult | null,
  formData: FormData,
): Promise<ContactResult> {
  if (String(formData.get("website") ?? "").trim()) {
    return { ok: true, ref: "GG-000000-0000", emailedCustomer: false };
  }
  const f = (name: string, max = 200) =>
    String(formData.get(name) ?? "").trim().slice(0, max);

  const name = f("name", 100);
  const email = f("email", 160).toLowerCase();
  const phone = f("phone", 30);
  const city = f("city", 60);
  const item = f("item", 160);
  const details = f("message", 2000);
  const source = sourcePath(f("source", 200));

  if (!name) return { ok: false, error: "Please enter your name." };
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (phone.replace(/\D/g, "").length < 7) {
    return { ok: false, error: "Please enter a phone number with country code." };
  }
  if (!QUICK_QUOTE_CITIES.includes(city)) return { ok: false, error: "Please choose a city." };
  if (!item) return { ok: false, error: "Please tell us what you need." };

  return saveAndNotify({
    name,
    company: "",
    email,
    phone,
    service: f("service", 60) || "General enquiry",
    city,
    item,
    quantity: f("quantity", 60),
    size: "",
    budget: "",
    deadline: "",
    installation: "",
    artwork: "",
    contactMethod: "",
    message: details,
    source,
  });
}
