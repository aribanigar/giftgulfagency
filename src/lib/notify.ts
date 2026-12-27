import { sendViaFormSubmit } from "@/lib/email/formsubmit";
import { ADMIN_NOTIFY_EMAIL, sendEmail } from "@/lib/email/send";
import {
  newEnquiryAdmin,
  quoteAcceptedAdmin,
  quoteCustomer,
} from "@/lib/email/templates";
import type { EmailEvent, Lead, Quote } from "@/lib/leads";

async function dispatch(
  kind: EmailEvent["kind"],
  to: string,
  mail: { subject: string; html: string },
  replyTo?: string,
): Promise<EmailEvent> {
  const result = await sendEmail({ to, ...mail, replyTo });
  return {
    kind,
    to,
    at: new Date().toISOString(),
    ok: result.ok,
    ...(result.ok ? {} : { error: result.error }),
  };
}

/**
 * New enquiry: alert the team inbox. Replies go straight to the customer.
 * FormSubmit first; the Hostinger mailbox is the fallback.
 */
export async function notifyNewEnquiry(
  lead: Lead,
  opts: { inAdmin: boolean },
): Promise<EmailEvent> {
  const sent = await sendViaFormSubmit(lead);
  if (sent.ok) {
    return {
      kind: "enquiry-admin",
      to: "FormSubmit",
      at: new Date().toISOString(),
      ok: true,
    };
  }
  console.error("[formsubmit failed]", lead.ref, sent.error);
  return dispatch("enquiry-admin", ADMIN_NOTIFY_EMAIL, newEnquiryAdmin(lead, opts), lead.email);
}

export function notifyQuoteToCustomer(lead: Lead, quote: Quote) {
  return dispatch(
    "quote-customer",
    lead.email,
    quoteCustomer(lead, quote),
    ADMIN_NOTIFY_EMAIL,
  );
}

export function notifyQuoteAccepted(lead: Lead, quote: Quote) {
  return dispatch(
    "accepted-admin",
    ADMIN_NOTIFY_EMAIL,
    quoteAcceptedAdmin(lead, quote),
    lead.email,
  );
}
