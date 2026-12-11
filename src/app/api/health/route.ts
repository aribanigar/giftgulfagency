import { NextResponse } from "next/server";
import { isEmailConfigured, lastEmailError } from "@/lib/email/send";
import { isLeadsStoreConfigured } from "@/lib/leads";

// Yes/no deploy check for the contact form: which server settings the
// running app can see, and the last mail error code. Never returns values.
export const dynamic = "force-dynamic";

export function GET() {
  const has = (k: string) => Boolean(process.env[k]);
  return NextResponse.json(
    {
      emailConfigured: isEmailConfigured(),
      leadsStoreConfigured: isLeadsStoreConfigured(),
      env: {
        SMTP_HOST: has("SMTP_HOST"),
        SMTP_PORT: process.env.SMTP_PORT ?? null,
        SMTP_USER: has("SMTP_USER"),
        SMTP_PASS: has("SMTP_PASS"),
        EMAIL_FROM: has("EMAIL_FROM"),
        ADMIN_NOTIFY_EMAIL: has("ADMIN_NOTIFY_EMAIL"),
        KV_REST_API_URL: has("KV_REST_API_URL") || has("UPSTASH_REDIS_REST_URL"),
        NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL ?? null,
      },
      lastEmailError: lastEmailError(),
      cwd: process.cwd(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
