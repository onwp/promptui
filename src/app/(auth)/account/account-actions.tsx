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

  const handleManageBilling = async () => {
    if (!hasCustomerId) return;
    setIsLoadingPortal(true);
    try {
      const res = await fetch(`/api/billing-portal`, { method: "POST" });
      if (!res.ok) {
        console.error("Billing portal request failed:", res.status);
        return;
      }
      const data = await res.json();
      if (data.url && typeof data.url === "string" && data.url.startsWith("https://")) {
        window.location.href = data.url;
      }
    } catch (err) {
      console.error("Billing portal fetch failed:", err);
    } finally {
      setIsLoadingPortal(false);
    }
  };

  return (
    <div className="mt-4">
      {isPro && hasCustomerId ? (
        <Button
          variant="outline"
          size="sm"
          onClick={handleManageBilling}
          disabled={isLoadingPortal}
        >
          {isLoadingPortal ? "Loading..." : "Manage Billing"}
        </Button>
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
