import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userProfiles } from "@/db/schema";
import { getUser } from "@/lib/auth/server";
import { getCustomerPortalUrl } from "@/lib/lemonsqueezy/client";
import { rateLimit } from "@/lib/rate-limit";

export async function POST() {
  const user = await getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await rateLimit(`billing:${user.id}`, { maxRequests: 5, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  // Get customer ID from profile
  const profile = await db
    .select({ lemonsqueezyCustomerId: userProfiles.lemonsqueezyCustomerId })
    .from(userProfiles)
    .where(eq(userProfiles.id, user.id))
    .limit(1);

  const customerId = profile[0]?.lemonsqueezyCustomerId;

  if (!customerId) {
    return NextResponse.json(
      { error: "No active subscription found" },
      { status: 404 }
    );
  }

  try {
    const portalUrl = await getCustomerPortalUrl(customerId);
    return NextResponse.json({ url: portalUrl });
  } catch {
    return NextResponse.json(
      { error: "Failed to get billing portal" },
      { status: 500 }
    );
  }
}
