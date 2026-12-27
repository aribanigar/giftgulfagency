import { serviceLabel } from "@/lib/email/templates";
import type { Lead } from "@/lib/leads";
import { siteConfig } from "@/lib/site-config";

// Enquiries reach the team through FormSubmit (formsubmit.co) because
// Hostinger blocks outbound mail from contact@giftsgulfagency.com
// ("554 5.7.1 Outbound sending is disabled for this account").
// The inbox must click FormSubmit's one-time "Activate Form" link; until then
// every call answers success "false" with HTTP 200.
const ENQUIRY_EMAIL = "giftsgulfadvertising@gmail.com";

export async function sendViaFormSubmit(
  lead: Lead,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const fields: Record<string, string | undefined> = {
    Reference: lead.ref,
    Name: lead.name,
    Company: lead.company,
    // FormSubmit uses the lowercase "email" field as the reply-to address.
    email: lead.email,
    Phone: lead.phone,
    "Preferred contact": lead.contactMethod,
    Service: serviceLabel(lead.service),
    Location: lead.city,
    "What they need": lead.item,
    Quantity: lead.quantity,
    "Size or specs": lead.size,
    "Needed by": lead.deadline,
    Installation: lead.installation,
    Artwork: lead.artwork,
    Budget: lead.budget,
    Details: lead.message,
    "Sent from page": lead.source ? `${siteConfig.url}${lead.source}` : undefined,
  };
  const filled = Object.fromEntries(Object.entries(fields).filter(([, v]) => v));

  try {
    const res = await fetch(`https://formsubmit.co/ajax/${ENQUIRY_EMAIL}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        // FormSubmit ties activation to the page, so always name the same one.
        Origin: siteConfig.url,
        Referer: `${siteConfig.url}/contact`,
      },
      body: JSON.stringify({
        ...filled,
        _subject: `New enquiry ${lead.ref}: ${lead.item || serviceLabel(lead.service)} from ${lead.name}`,
        _template: "table",
        _captcha: "false",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const text = await res.text();
    let reply: { success?: string | boolean; message?: string } = {};
    try {
      reply = JSON.parse(text);
    } catch {
      // An HTML page (outage or bot check) is a failure, handled below.
    }
    if (res.ok && String(reply.success) === "true") return { ok: true };
    return {
      ok: false,
      error: `FormSubmit ${res.status}: ${(reply.message ?? "unexpected reply").slice(0, 200)}`,
    };
  } catch (err) {
    return { ok: false, error: `FormSubmit: ${err instanceof Error ? err.message : "failed"}` };
  }
}
