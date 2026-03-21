import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { prompts, userProfiles } from "@/db/schema";
import { getUser } from "@/lib/auth/server";
import { saveScreenSchema } from "@/lib/validations/screens";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ screenId: string }> }
) {
  const { screenId } = await params;

  const validation = saveScreenSchema.safeParse({ screenId });
  if (!validation.success) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: "Invalid screen ID" } },
      { status: 400 }
    );
  }

  const user = await getUser();

  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to view prompts" } },
      { status: 401 }
    );
  }

  const rl = await rateLimit(`prompts:${user.id}`, { maxRequests: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many requests" } },
      { status: 429 }
    );
  }

  // Check subscription tier
  const profile = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.id, user.id))
    .limit(1);

  const tier = profile[0]?.subscriptionTier
  const isPro =
    (tier === "pro" || tier === "max") &&
    (!profile[0]?.subscriptionEndsAt ||
      new Date(profile[0].subscriptionEndsAt) > new Date());

  if (!isPro) {
    return NextResponse.json(
      {
        error: {
          code: "PRO_REQUIRED",
          message: "Upgrade to Pro to access prompts",
        },
      },
      { status: 403 }
    );
  }

  try {
    const screenPrompts = await db
      .select()
      .from(prompts)
      .where(eq(prompts.screenId, screenId));

    return NextResponse.json({ data: screenPrompts });
  } catch {
    return NextResponse.json(
      { error: { code: "FETCH_ERROR", message: "Failed to fetch prompts" } },
      { status: 500 }
    );
  }
}
