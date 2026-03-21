import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth/server";
import { createCheckout } from "@/lib/lemonsqueezy/client";
import { rateLimit } from "@/lib/rate-limit";

export async function POST() {
  const user = await getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sign in to upgrade" },
      { status: 401 }
    );
  }

  const rl = await rateLimit(`checkout:${user.id}`, { maxRequests: 5, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429 }
    );
  }

  try {
    const checkoutUrl = await createCheckout({
      email: user.email,
      customData: { user_id: user.id },
    });

    return NextResponse.json({ url: checkoutUrl });
  } catch {
    return NextResponse.json(
      { error: "Failed to create checkout" },
      { status: 500 }
    );
  }
}
