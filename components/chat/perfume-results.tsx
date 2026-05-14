"use client";

import type { UseChatHelpers } from "@ai-sdk/react";
import { Loader2Icon } from "lucide-react";
import { useState } from "react";
import type { ChatMessage } from "@/lib/types";

type PerfumeResult = {
  slug: string;
  name: string;
  brand: string | null;
  description: string | null;
  imageUrl: string | null;
  gender: "women" | "men" | "unisex" | null;
  rating: number | null;
  ratingCount: number | null;
  topNotes: string[] | null;
  heartNotes: string[] | null;
  baseNotes: string[] | null;
  similarity: number;
};

type PerfumeSearchOutput =
  | { results: PerfumeResult[]; message?: string }
  | { error: string };

function NoteRow({ label, notes }: { label: string; notes: string[] | null }) {
  if (!notes || notes.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-wrap items-baseline gap-1.5 text-[12px]">
      <span className="w-12 shrink-0 font-medium text-muted-foreground/70">
        {label}
      </span>
      <span className="text-foreground/80">{notes.join(", ")}</span>
    </div>
  );
}

function PerfumeCard({
  perfume,
  onSelect,
  isPending,
  isDisabled,
}: {
  perfume: PerfumeResult;
  onSelect: (perfume: PerfumeResult) => void;
  isPending: boolean;
  isDisabled: boolean;
}) {
  return (
    <button
      className="group flex w-full gap-4 rounded-2xl border border-border/50 bg-card/40 p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:bg-card/80 hover:shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:bg-card/40 disabled:hover:shadow-none aria-busy:cursor-wait"
      aria-busy={isPending}
      disabled={isDisabled}
      onClick={() => onSelect(perfume)}
      type="button"
    >
      {perfume.imageUrl ? (
        // biome-ignore lint/performance/noImgElement: remote catalog images, avoids next/image remote config
        <img
          alt={perfume.name}
          className="h-32 w-24 shrink-0 rounded-lg object-cover ring-1 ring-border/40"
          loading="lazy"
          src={perfume.imageUrl}
        />
      ) : (
        <div className="h-32 w-24 shrink-0 rounded-lg bg-muted" />
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold text-[15px] leading-tight">
              {perfume.name}
            </p>
            {perfume.brand && (
              <p className="truncate text-[12px] text-muted-foreground">
                {perfume.brand}
              </p>
            )}
          </div>
          {typeof perfume.rating === "number" && (
            <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">
              ★ {perfume.rating.toFixed(1)}
              {perfume.ratingCount ? ` (${perfume.ratingCount})` : ""}
            </span>
          )}
        </div>

        {perfume.description && (
          <p className="line-clamp-2 text-[12px] leading-snug text-muted-foreground">
            {perfume.description}
          </p>
        )}

        <div className="flex flex-col gap-1">
          <NoteRow label="Top" notes={perfume.topNotes} />
          <NoteRow label="Heart" notes={perfume.heartNotes} />
          <NoteRow label="Base" notes={perfume.baseNotes} />
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            {perfume.gender && (
              <span className="w-fit rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground capitalize">
                {perfume.gender}
              </span>
            )}
            <span className="w-fit rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
              {Math.round(perfume.similarity * 100)}% match
            </span>
          </div>
          {isPending ? (
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
              <Loader2Icon className="size-3 animate-spin" />
              Loading reviews&hellip;
            </span>
          ) : (
            <span className="text-[11px] font-medium text-muted-foreground/70 transition-colors group-hover:text-foreground">
              Click for reviews &amp; details &rarr;
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

export function PerfumeResults({
  output,
  sendMessage,
}: {
  output: PerfumeSearchOutput;
  sendMessage: UseChatHelpers<ChatMessage>["sendMessage"];
}) {
  if ("error" in output) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-[13px] text-red-500 dark:bg-red-950/50">
        Perfume search failed: {output.error}
      </div>
    );
  }

  if (output.results.length === 0) {
    return (
      <div className="rounded-lg border border-border/50 bg-card/40 p-3 text-[13px] text-muted-foreground">
        {output.message ?? "No matching perfumes found."}
      </div>
    );
  }

  return <PerfumeList results={output.results} sendMessage={sendMessage} />;
}

function PerfumeList({
  results,
  sendMessage,
}: {
  results: PerfumeResult[];
  sendMessage: UseChatHelpers<ChatMessage>["sendMessage"];
}) {
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);

  const handleSelect = (perfume: PerfumeResult) => {
    // Guard: a card can only fire once — clicking again (or another card)
    // while a request is in flight is ignored.
    if (pendingSlug) {
      return;
    }
    setPendingSlug(perfume.slug);

    const label = perfume.brand
      ? `${perfume.name} by ${perfume.brand}`
      : perfume.name;
    sendMessage({
      role: "user",
      parts: [
        {
          type: "text",
          text: `Tell me more about ${label} — what do the reviews and comments say about it? Share the pros, cons and best season. (slug: ${perfume.slug})`,
        },
      ],
    });
  };

  return (
    <div className="flex w-full flex-col gap-3">
      {results.map((perfume) => (
        <PerfumeCard
          isDisabled={pendingSlug !== null}
          isPending={pendingSlug === perfume.slug}
          key={perfume.slug}
          onSelect={handleSelect}
          perfume={perfume}
        />
      ))}
    </div>
  );
}
