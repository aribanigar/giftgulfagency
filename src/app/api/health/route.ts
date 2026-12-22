import { NextResponse } from "next/server";
import { isEmailConfigured } from "@/lib/email/send";
import { isLeadsStoreConfigured } from "@/lib/leads";

// Yes/no deploy check for the contact form: booleans only, never values.
// The last SMTP error is shown on the /admin dashboard instead.
export const dynamic = "force-dynamic";

export function GET() {
  const has = (k: string) => Boolean(process.env[k]);
  return NextResponse.json(
    {
      emailConfigured: isEmailConfigured(),
      leadsStoreConfigured: isLeadsStoreConfigured(),
      env: {
        SMTP_HOST: has("SMTP_HOST"),
        SMTP_USER: has("SMTP_USER"),
        SMTP_PASS: has("SMTP_PASS"),
        EMAIL_FROM: has("EMAIL_FROM"),
        ADMIN_NOTIFY_EMAIL: has("ADMIN_NOTIFY_EMAIL"),
        ADMIN_PASSWORD: has("ADMIN_PASSWORD"),
        ADMIN_SESSION_SECRET: has("ADMIN_SESSION_SECRET"),
        KV_REST_API_URL: has("KV_REST_API_URL") || has("UPSTASH_REDIS_REST_URL"),
        NEXT_PUBLIC_SITE_URL: has("NEXT_PUBLIC_SITE_URL"),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
