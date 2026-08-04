"use client";

import type { UseChatHelpers } from "@ai-sdk/react";
import { ChevronRight, Loader2, Star } from "lucide-react";
import { useState } from "react";
import { useLocale, useTranslate } from "@/lib/i18n-context";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/lib/types";

// ─── Types ──────────────────────────────────────────────────────────────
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

// ─── Bottle placeholder (SVG) ──────────────────────────────────────────
function BottleArt({
  brand,
  name,
  size = "md",
}: {
  brand: string | null;
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "lg" ? { w: 160, h: 230 } : size === "sm" ? { w: 64, h: 96 } : { w: 96, h: 128 };
  return (
    <div
      aria-label={`${brand ?? ""} ${name}`}
      className="bottle-ph shrink-0 relative overflow-hidden rounded-md ring-1 ring-border/50"
      style={{
        width: dims.w,
        height: dims.h,
        background:
          "linear-gradient(180deg, color-mix(in oklab, var(--gold, var(--primary)) 14%, var(--card)) 0%, color-mix(in oklab, var(--gold, var(--primary)) 6%, var(--card)) 40%, var(--card) 100%)",
      }}
    >
      <div className="absolute inset-0 grid place-items-center">
        <svg className="h-[78%] w-auto" fill="none" viewBox="0 0 80 120">
          <rect
            fill="color-mix(in oklab, var(--gold, var(--primary)) 70%, transparent)"
            height="10"
            rx="1.5"
            width="16"
            x="32"
            y="4"
          />
          <rect
            fill="color-mix(in oklab, var(--gold, var(--primary)) 50%, transparent)"
            height="6"
            width="12"
            x="34"
            y="14"
          />
          <path
            d="M22 26 L58 26 L62 38 L62 110 Q62 116 56 116 L24 116 Q18 116 18 110 L18 38 Z"
            fill="color-mix(in oklab, var(--gold, var(--primary)) 16%, var(--card))"
            stroke="color-mix(in oklab, var(--gold, var(--primary)) 60%, transparent)"
            strokeWidth="1.2"
          />
          <rect
            fill="color-mix(in oklab, var(--background) 60%, transparent)"
            height="22"
            rx="1"
            stroke="color-mix(in oklab, var(--gold, var(--primary)) 40%, transparent)"
            strokeWidth=".8"
            width="28"
            x="26"
            y="74"
          />
          <text
            fill="color-mix(in oklab, var(--gold, var(--primary)) 90%, var(--foreground))"
            fontFamily='"Cormorant Garamond", serif'
            fontSize="6"
            letterSpacing="1.4"
            textAnchor="middle"
            x="40"
            y="86"
          >
            {(brand ?? "Perfumes").slice(0, 12).toUpperCase()}
          </text>
          <text
            fill="color-mix(in oklab, var(--foreground) 70%, transparent)"
            fontFamily="Geist, sans-serif"
            fontSize="3.4"
            letterSpacing=".4"
            textAnchor="middle"
            x="40"
            y="93"
          >
            {name.slice(0, 16)}
          </text>
        </svg>
      </div>
    </div>
  );
}

// ─── Note row ───────────────────────────────────────────────────────────
function NoteRow({
  label,
  notes,
}: {
  label: string;
  notes: string[] | null;
}) {
  if (!notes || notes.length === 0) {
    return null;
  }
  return (
    <div className="grid grid-cols-[44px_1fr] gap-2 text-[12.5px] leading-snug">
      <span className="pt-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="truncate text-foreground/85">{notes.join(", ")}</span>
    </div>
  );
}

// ─── Card ───────────────────────────────────────────────────────────────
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
  const t = useTranslate();
  const locale = useLocale();

  return (
    <button
      aria-busy={isPending}
      className={cn(
        "group flex w-full gap-4 rounded-2xl border border-border bg-card p-4 text-left transition-all duration-200",
        "hover:-translate-y-0.5 hover:bg-accent/50 hover:shadow-[var(--shadow-float)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:bg-card disabled:hover:shadow-none",
        "aria-busy:cursor-wait",
      )}
      disabled={isDisabled}
      onClick={() => onSelect(perfume)}
      type="button"
    >
      {perfume.imageUrl ? (
        // biome-ignore lint/performance/noImgElement: remote catalog images
        <img
          alt={perfume.name}
          className="h-32 w-24 shrink-0 rounded-md object-cover ring-1 ring-border/50"
          loading="lazy"
          src={perfume.imageUrl}
        />
      ) : (
        <BottleArt brand={perfume.brand} name={perfume.name} />
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-0.5 truncate text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">
              {perfume.brand}
            </div>
            <div className="truncate font-serif text-[19px] leading-tight text-foreground">
              {perfume.name}
            </div>
          </div>
          {typeof perfume.rating === "number" && (
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-muted px-1.5 py-1 text-[11px] font-medium text-foreground">
              <Star className="size-3 fill-[var(--gold,currentColor)] text-[var(--gold,currentColor)]" />
              {perfume.rating.toFixed(1)}
              {perfume.ratingCount ? (
                <span className="font-normal text-muted-foreground/80">
                  ({perfume.ratingCount.toLocaleString(locale)})
                </span>
              ) : null}
            </span>
          )}
        </div>

        {perfume.description && (
          <p className="line-clamp-2 text-[12.5px] leading-snug text-muted-foreground">
            {perfume.description}
          </p>
        )}

        <div className="flex flex-col gap-0.5">
          <NoteRow label={t("detail.notesTop")} notes={perfume.topNotes} />
          <NoteRow label={t("detail.notesHeart")} notes={perfume.heartNotes} />
          <NoteRow label={t("detail.notesBase")} notes={perfume.baseNotes} />
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          {perfume.gender && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10.5px] capitalize text-muted-foreground">
              {perfume.gender}
            </span>
          )}
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-border bg-card px-2 py-0.5 text-[10.5px] font-medium">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: "var(--gold, currentColor)" }}
            />
            {t("results.match", { n: Math.round(perfume.similarity * 100) })}
          </span>
          {isPending ? (
            <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground">
              <Loader2 className="size-3 animate-spin" />
              {t("results.loadingReviews")}
            </span>
          ) : (
            <span className="ml-auto inline-flex items-center gap-1 whitespace-nowrap text-[11.5px] font-medium text-muted-foreground/80 transition-colors group-hover:text-foreground">
              {t("results.viewDetails")} <ChevronRight className="size-3" />
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

// ─── PerfumeResults — entry rendered inside chat message ───────────────
export function PerfumeResults({
  output,
  sendMessage,
}: {
  output: PerfumeSearchOutput;
  sendMessage: UseChatHelpers<ChatMessage>["sendMessage"];
}) {
  const t = useTranslate();

  if ("error" in output) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-[13px] text-red-500 dark:bg-red-950/50">
        {t("results.searchFailed")} {output.error}
      </div>
    );
  }

  if (output.results.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card/40 p-3 text-[13px] text-muted-foreground">
        {output.message ?? t("results.empty")}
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
  const t = useTranslate();
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);

  const handleSelect = (perfume: PerfumeResult) => {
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
          text: t("results.tellMeMore", { label, slug: perfume.slug }),
        },
      ],
    });
  };

  return (
    <div className="flex w-full flex-col gap-2.5 rounded-2xl border border-border bg-card/30 p-3">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span className="text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
            Rekomendacje
          </span>
          <span className="text-[11px] text-muted-foreground/70">
            {results.length} pozycji
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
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

      <div className="px-1 pt-1">
        <span className="text-[11px] text-muted-foreground/70">
          {t("results.hint")}
        </span>
      </div>
    </div>
  );
}
