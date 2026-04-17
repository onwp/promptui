/**
 * Shared subscription helpers.
 * Single source of truth for "is this user on a paid plan?" logic.
 */

import type { SubscriptionTier } from "@/types/database";

// Grace period covers late webhook delivery from LemonSqueezy (retries, network delays).
// Without this, paying users briefly lose Pro access between renewsAt and webhook arrival.
const GRACE_PERIOD_MS = 2 * 24 * 60 * 60 * 1000; // 2 days

interface SubscriptionProfile {
  subscriptionTier?: string | null;
  subscriptionEndsAt?: Date | string | null;
}

export function checkIsPro(profile: SubscriptionProfile | undefined | null): boolean {
  if (!profile) return false;
  const tier = profile.subscriptionTier;
  if (tier !== "pro" && tier !== "max") return false;
  if (!profile.subscriptionEndsAt) return true;
  return new Date(profile.subscriptionEndsAt).getTime() + GRACE_PERIOD_MS > Date.now();
}

/**
 * Map a LemonSqueezy subscription `status` onto our internal tier.
 * Only `active` and `on_trial` grant Pro access; everything else (including
 * `past_due`, `cancelled`, `expired`, `unpaid`) downgrades to free.
 * The 2-day grace period in `checkIsPro` covers legitimate webhook delays.
 */
export function tierFromLemonSqueezyStatus(status: string | undefined | null): SubscriptionTier {
  return status === "active" || status === "on_trial" ? "pro" : "free";
}
