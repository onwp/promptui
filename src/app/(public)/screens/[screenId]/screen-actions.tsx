"use client";

import { useState, useTransition } from "react";
import { Bookmark, Copy, Check, Share2, MessageCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { saveScreen, unsaveScreen } from "@/app/actions/screens";

interface ScreenActionsProps {
  screenId: string;
  imageUrl: string | null;
  isSaved?: boolean;
}

export function SaveButton({ screenId, isSaved: initialSaved = false }: ScreenActionsProps) {
  const [isSaved, setIsSaved] = useState(initialSaved);
  const [isPending, startTransition] = useTransition();

  const handleToggleSave = () => {
    startTransition(async () => {
      if (isSaved) {
        const result = await unsaveScreen(screenId);
        if (!result.error) setIsSaved(false);
      } else {
        const result = await saveScreen(screenId);
        if (result.success) setIsSaved(true);
      }
    });
  };

  return (
    <button
      onClick={handleToggleSave}
      disabled={isPending}
      className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
        isSaved
          ? "bg-blue-500 text-white hover:bg-blue-600"
          : "bg-white text-black hover:bg-white/90"
      } disabled:opacity-50`}
    >
      <Bookmark className={`size-4 ${isSaved ? "fill-current" : ""}`} />
      <span>{isPending ? "..." : isSaved ? "Saved" : "Save"}</span>
    </button>
  );
}

export function CopyButton({ imageUrl }: { imageUrl: string | null }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!imageUrl) return;
    try {
      await navigator.clipboard.writeText(imageUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may fail
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-colors"
    >
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      <span>{copied ? "Copied!" : "Copy"}</span>
    </button>
  );
}

export function ShareButton({ screenId }: { screenId: string }) {
  const handleShare = async () => {
    const url = `${window.location.origin}/screens/${screenId}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "PromptUI Screen", url });
      } else {
        await navigator.clipboard.writeText(url);
      }
    } catch {
      // User cancelled or clipboard unavailable
    }
  };

  return (
    <button
      onClick={handleShare}
      className="flex items-center justify-center size-10 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors"
    >
      <Share2 className="size-5" />
    </button>
  );
}

export function NavigationArrows({
  prevScreenId,
  nextScreenId,
}: {
  prevScreenId: string | null;
  nextScreenId: string | null;
}) {
  return (
    <>
      {prevScreenId && (
        <a
          href={`/screens/${prevScreenId}`}
          className="absolute left-4 md:left-6 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center size-12 rounded-full bg-white/10 text-white/70 hover:text-white hover:bg-white/20 transition-colors"
        >
          <ChevronLeft className="size-6" />
        </a>
      )}
      {nextScreenId && (
        <a
          href={`/screens/${nextScreenId}`}
          className="absolute right-4 md:right-6 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center size-12 rounded-full bg-white/10 text-white/70 hover:text-white hover:bg-white/20 transition-colors"
        >
          <ChevronRight className="size-6" />
        </a>
      )}
    </>
  );
}
