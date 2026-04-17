"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PricingModal } from "@/components/pricing";

interface AccountActionsProps {
  isPro: boolean;
  hasCustomerId: boolean;
}

export function AccountActions({ isPro, hasCustomerId }: AccountActionsProps) {
  const [pricingOpen, setPricingOpen] = useState(false);
  const [isLoadingPortal, setIsLoadingPortal] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);

  const handleManageBilling = async () => {
    if (!hasCustomerId) return;
    setIsLoadingPortal(true);
    setPortalError(null);
    try {
      const res = await fetch(`/api/billing-portal`, { method: "POST" });
      if (!res.ok) {
        setPortalError("Couldn't open billing portal. Please try again.");
        return;
      }
      const data = (await res.json()) as { url?: unknown };
      if (typeof data.url === "string" && data.url.startsWith("https://")) {
        window.location.href = data.url;
        return;
      }
      setPortalError("Couldn't open billing portal. Please try again.");
    } catch {
      setPortalError("Network error. Please check your connection and try again.");
    } finally {
      setIsLoadingPortal(false);
    }
  };

  return (
    <div className="mt-4 space-y-2">
      {isPro && hasCustomerId ? (
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={handleManageBilling}
            disabled={isLoadingPortal}
          >
            {isLoadingPortal ? "Loading..." : "Manage Billing"}
          </Button>
          {portalError && (
            <p role="alert" className="text-sm text-destructive">
              {portalError}
            </p>
          )}
        </>
      ) : (
        <>
          <Button size="sm" onClick={() => setPricingOpen(true)}>
            Upgrade to Pro
          </Button>
          <PricingModal open={pricingOpen} onOpenChange={setPricingOpen} />
        </>
      )}
    </div>
  );
}
