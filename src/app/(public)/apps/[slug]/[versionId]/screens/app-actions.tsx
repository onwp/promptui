"use client";

import { useState, useTransition } from "react";
import { MoreHorizontal } from "lucide-react";
import { rateApp } from "@/app/actions/screens";

interface AppActionsProps {
  appId: string;
  userRating?: number;
}

export function AppActionButtons({ appId, userRating = 0 }: AppActionsProps) {
  const [isPending, startTransition] = useTransition();
  const [currentRating, setCurrentRating] = useState(userRating);
  const [showRating, setShowRating] = useState(false);

  const handleRate = (rating: number) => {
    startTransition(async () => {
      const result = await rateApp(appId, rating);
      if (!result.error) {
        setCurrentRating(rating);
        setShowRating(false);
      }
    });
  };

  return (
    <div className="flex gap-x-2">
      {/* Rate Button */}
      <div className="relative">
        <button
          className="btn-secondary"
          onClick={() => setShowRating(!showRating)}
        >
          <span className="flex items-center justify-center gap-x-2">
            <span>{currentRating > 0 ? `Rated ${currentRating}/5` : "Rate"}</span>
          </span>
        </button>

        {showRating && (
          <div className="absolute top-full mt-2 left-0 z-10 flex gap-1 p-2 rounded-lg bg-background border shadow-lg">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => handleRate(star)}
                disabled={isPending}
                className={`size-8 rounded-full flex items-center justify-center text-sm transition-colors ${
                  star <= currentRating
                    ? "bg-foreground text-background"
                    : "bg-secondary hover:bg-secondary/80"
                }`}
              >
                {star}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* More Button */}
      <button className="btn-secondary px-3">
        <MoreHorizontal className="size-5" />
      </button>
    </div>
  );
}
