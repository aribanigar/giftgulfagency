"use server";

import { revalidatePath } from "next/cache";
import {
  checkPassword,
  createSession,
  destroySession,
  isAdminConfigured,
  isAuthenticated,
} from "@/lib/admin-auth";
import { updateSettings, type SiteSettings } from "@/lib/settings";
import { rateLimit } from "@/lib/rate-limit";

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function loginAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!isAdminConfigured()) {
    return {
      ok: false,
      error:
        "ADMIN_PASSWORD isn't set for this project yet. Add it in Vercel's Environment Variables first.",
    };
  }
  if (!(await rateLimit("admin-login", 10, 15 * 60))) {
    return { ok: false, error: "Too many sign-in attempts. Try again in 15 minutes." };
  }
  const password = String(formData.get("password") ?? "");
  if (!checkPassword(password)) {
    return { ok: false, error: "Incorrect password." };
  }
  await createSession();
  return { ok: true };
}

export async function logoutAction() {
  await destroySession();
}

export async function updateSettingsAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!(await isAuthenticated())) return { ok: false, error: "Not signed in." };
  const field = (name: string) => String(formData.get(name) ?? "").trim();

  const partial: Partial<SiteSettings> = {
    contactEmail: field("contactEmail"),
    contactPhone: field("contactPhone"),
    address: field("address"),
    socialLinks: {
      facebook: field("socialFacebook"),
      instagram: field("socialInstagram"),
      linkedin: field("socialLinkedin"),
      tiktok: field("socialTiktok"),
      youtube: field("socialYoutube"),
      x: field("socialX"),
    },
    featuredVideo: {
      url: field("videoUrl"),
      title: field("videoTitle") || "See Gifts Gulf Advertising in action",
    },
  };

  // Links render as hrefs and the video as an embed: only https URLs (or blank).
  const badUrl = [
    ...Object.entries(partial.socialLinks ?? {}),
    ["video", partial.featuredVideo?.url ?? ""],
  ].find(([, url]) => url && !isHttpsUrl(url));
  if (badUrl) {
    return { ok: false, error: `The ${badUrl[0]} link must be a full https:// URL.` };
  }
  if (partial.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(partial.contactEmail)) {
    return { ok: false, error: "Enter a valid contact email." };
  }

  try {
    await updateSettings(partial);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not save settings.",
    };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}
