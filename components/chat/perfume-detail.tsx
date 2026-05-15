"use client";

import {
  Bookmark,
  ChevronLeft,
  Heart,
  Share2,
  Star,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types — shape z lib/ai/tools/get-perfume-details.ts ───────────────
export type PerfumeDetailsOutput = {
  slug: string;
  name: string;
  brand: string | null;
  rating: number | null;
  ratingCount: number | null;
  reviews: string[];
  // Optional — present only if the detail tool is enriched with them.
  pros?: string[];
  cons?: string[];
  longevity?: string | null;
  sillage?: string | null;
  season?: string | null;
  timeOfDay?: string | null;
  valueForMoney?: string | null;
  // Optional vote breakdowns (jeśli tool je zwróci jako rozbity:
  //   votes: { longevity?: { label: string; pct: number }[], sillage?: ..., season?: ... }
  votes?: {
    longevity?: { label: string; pct: number }[];
    sillage?: { label: string; pct: number }[];
    season?: { label: string; pct: number }[];
  };
  // Optional notes (jeśli detail tool dołoży piramidę nut)
  topNotes?: string[] | null;
  heartNotes?: string[] | null;
  baseNotes?: string[] | null;
  description?: string | null;
  imageUrl?: string | null;
};

// ─── Small atoms ───────────────────────────────────────────────────────
function StatPill({ label, value }: { label: string; value: string | null }) {
  if (!value) {
    return null;
  }
  return (
    <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-card px-3 py-2.5">
      <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </div>
      <div className="font-serif text-[16px] leading-tight text-foreground">
        {value}
      </div>
    </div>
  );
}

function VoteBars({ items }: { items: { label: string; pct: number }[] }) {
  return (
    <div className="flex flex-col gap-1.5">
      {items.map((it) => (
        <div
          className="grid grid-cols-[120px_1fr_36px] items-center gap-2.5 text-[12px]"
          key={it.label}
        >
          <span className="truncate text-muted-foreground">{it.label}</span>
          <div
            className="h-1.5 overflow-hidden rounded-full"
            style={{
              background:
                "color-mix(in oklab, var(--foreground) 8%, transparent)",
            }}
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${it.pct}%`,
                background:
                  "linear-gradient(90deg, color-mix(in oklab, var(--gold, var(--primary)) 80%, transparent), var(--gold, var(--primary)))",
              }}
            />
          </div>
          <span className="text-right text-[11px] tabular-nums text-muted-foreground">
            {it.pct}%
          </span>
        </div>
      ))}
    </div>
  );
}

function PillList({ items, tone }: { items: string[]; tone: "pos" | "neg" }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((it, i) => (
        <li className="flex items-start gap-2 text-[13px] leading-snug" key={i}>
          <span
            className={cn(
              "mt-1.5 h-1 w-3 shrink-0 rounded-full",
              tone === "pos"
                ? "bg-[var(--gold,currentColor)]"
                : "bg-muted-foreground/40"
            )}
          />
          <span className="text-foreground/90">{it}</span>
        </li>
      ))}
    </ul>
  );
}

function ReviewCard({ text, i }: { text: string; i: number }) {
  return (
    <article className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5">
      <header className="flex items-center gap-2">
        <span className="grid size-6 place-items-center rounded-full bg-accent text-[10px] font-medium text-foreground ring-1 ring-border">
          {String.fromCharCode(65 + (i % 26))}
        </span>
        <span className="text-[12px] text-muted-foreground">
          Anonimowa recenzja
        </span>
        <span className="text-[11px] text-muted-foreground/60">
          · zweryfikowany zakup
        </span>
        <div
          className="ml-auto flex items-center gap-1"
          style={{ color: "var(--gold, currentColor)" }}
        >
          {[1, 2, 3, 4].map((n) => (
            <Star className="size-3 fill-current" key={n} />
          ))}
          <Star className="size-3 fill-current opacity-30" />
        </div>
      </header>
      <p className="text-[13px] leading-[1.65] text-foreground/85">{text}</p>
      <footer className="flex items-center gap-3 pt-1">
        <button
          className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground hover:text-foreground"
          type="button"
        >
          <ThumbsUp className="size-3" /> pomocne
        </button>
        <button
          className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground hover:text-foreground"
          type="button"
        >
          <ThumbsDown className="size-3" />
        </button>
      </footer>
    </article>
  );
}

// ─── Main ──────────────────────────────────────────────────────────────
export function PerfumeDetail({
  details,
  onBack,
}: {
  details: PerfumeDetailsOutput;
  onBack?: () => void;
}) {
  const pros = details.pros ?? [];
  const cons = details.cons ?? [];
  const hasStats = Boolean(
    details.longevity ||
      details.sillage ||
      details.timeOfDay ||
      details.season ||
      details.valueForMoney
  );
  const hasNotes = Boolean(details.topNotes && details.topNotes.length > 0);

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
      {/* Hero */}
      <div className="flex flex-col gap-6 border-b border-border bg-gradient-to-b from-accent/40 to-transparent p-5 md:flex-row md:p-6">
        {details.imageUrl ? (
          // biome-ignore lint/performance/noImgElement: catalog image
          <img
            alt={details.name}
            className="h-[230px] w-[160px] shrink-0 rounded-md object-cover ring-1 ring-border/50"
            loading="lazy"
            src={details.imageUrl}
          />
        ) : (
          <div
            aria-hidden
            className="h-[230px] w-[160px] shrink-0 rounded-md ring-1 ring-border/50"
            style={{
              background:
                "linear-gradient(180deg, color-mix(in oklab, var(--gold, var(--primary)) 14%, var(--card)) 0%, var(--card) 100%)",
            }}
          />
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex items-center justify-between">
            {onBack && (
              <button
                className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground"
                onClick={onBack}
                type="button"
              >
                <ChevronLeft className="size-3" /> Wróć do listy
              </button>
            )}
            <div className="ml-auto flex items-center gap-1">
              <button
                aria-label="Zapisz"
                className="grid size-8 place-items-center rounded-md border border-border bg-card hover:bg-accent"
                type="button"
              >
                <Heart className="size-3.5" />
              </button>
              <button
                aria-label="Wishlist"
                className="grid size-8 place-items-center rounded-md border border-border bg-card hover:bg-accent"
                type="button"
              >
                <Bookmark className="size-3.5" />
              </button>
              <button
                aria-label="Udostępnij"
                className="grid size-8 place-items-center rounded-md border border-border bg-card hover:bg-accent"
                type="button"
              >
                <Share2 className="size-3.5" />
              </button>
            </div>
          </div>

          <div>
            {details.brand && (
              <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                {details.brand}
              </div>
            )}
            <h2 className="mt-0.5 font-serif text-[34px] leading-[1.05] text-foreground md:text-[40px]">
              {details.name}
            </h2>
            {details.description && (
              <p className="mt-2 max-w-prose text-[13px] text-muted-foreground/90">
                {details.description}
              </p>
            )}
          </div>

          {typeof details.rating === "number" && (
            <div className="mt-1 flex items-center gap-4">
              <div className="flex items-baseline gap-2">
                <span className="font-serif text-[26px] leading-none">
                  {details.rating.toFixed(1)}
                </span>
                <span className="text-[11px] text-muted-foreground">/5</span>
              </div>
              <div
                className="flex items-center"
                style={{ color: "var(--gold, currentColor)" }}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    className={cn(
                      "size-3.5 fill-current",
                      n <= Math.round(details.rating ?? 0) ? "" : "opacity-30"
                    )}
                    key={n}
                  />
                ))}
              </div>
              {details.ratingCount ? (
                <span className="text-[12px] text-muted-foreground">
                  z {details.ratingCount.toLocaleString("pl")} opinii
                </span>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Quick stats */}
      {hasStats && (
        <div className="grid grid-cols-2 gap-2 border-b border-border p-4 md:grid-cols-5 md:p-5">
          <StatPill label="Trwałość" value={details.longevity ?? null} />
          <StatPill label="Sillage" value={details.sillage ?? null} />
          <StatPill label="Pora" value={details.timeOfDay ?? null} />
          <StatPill label="Sezon" value={details.season ?? null} />
          <StatPill label="Wartość" value={details.valueForMoney ?? null} />
        </div>
      )}

      {/* Pros/Cons + (optional) notes pyramid */}
      {(pros.length > 0 || cons.length > 0 || hasNotes) && (
        <div
          className={cn(
            "grid gap-5 border-b border-border p-4 md:p-5",
            hasNotes ? "md:grid-cols-[1fr_320px]" : "md:grid-cols-1"
          )}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {pros.length > 0 && (
              <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background/40 p-4">
                <div className="flex items-center gap-2">
                  <span
                    className="grid size-6 place-items-center rounded-md font-bold"
                    style={{
                      background:
                        "color-mix(in oklab, var(--gold, currentColor) 15%, transparent)",
                      color: "var(--gold, currentColor)",
                    }}
                  >
                    +
                  </span>
                  <h3 className="font-serif text-[16px]">Zalety</h3>
                </div>
                <PillList items={pros} tone="pos" />
              </div>
            )}
            {cons.length > 0 && (
              <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background/40 p-4">
                <div className="flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-md bg-muted font-bold text-muted-foreground">
                    −
                  </span>
                  <h3 className="font-serif text-[16px]">Wady</h3>
                </div>
                <PillList items={cons} tone="neg" />
              </div>
            )}
          </div>

          {hasNotes && (
            <aside className="flex flex-col gap-3 rounded-xl border border-border bg-background/40 p-4">
              <h3 className="font-serif text-[16px]">Piramida nut</h3>
              <div className="flex flex-col items-center gap-2">
                <div className="w-[88%] truncate rounded-full border border-border bg-card px-3 py-1.5 text-center text-[12px] text-foreground">
                  {details.topNotes?.join(" · ")}
                </div>
                <div className="w-[72%] truncate rounded-full border border-border bg-card px-3 py-1.5 text-center text-[12px] text-foreground">
                  {details.heartNotes?.join(" · ")}
                </div>
                <div className="w-[56%] truncate rounded-full border border-border bg-card px-3 py-1.5 text-center text-[12px] text-foreground">
                  {details.baseNotes?.join(" · ")}
                </div>
              </div>
              <div className="flex justify-between pt-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                <span>Top</span>
                <span>Serce</span>
                <span>Baza</span>
              </div>
            </aside>
          )}
        </div>
      )}

      {/* Vote breakdowns */}
      {details.votes && (
        <div className="flex flex-col gap-5 border-b border-border p-4 md:p-5">
          <h3 className="font-serif text-[15px] italic text-foreground">
            Co mówią ludzie
          </h3>
          <div className="grid gap-5 md:grid-cols-3">
            {details.votes.longevity && (
              <div className="flex flex-col gap-2">
                <h4 className="text-[12px] uppercase tracking-[0.14em] text-muted-foreground">
                  Trwałość
                </h4>
                <VoteBars items={details.votes.longevity} />
              </div>
            )}
            {details.votes.sillage && (
              <div className="flex flex-col gap-2">
                <h4 className="text-[12px] uppercase tracking-[0.14em] text-muted-foreground">
                  Sillage
                </h4>
                <VoteBars items={details.votes.sillage} />
              </div>
            )}
            {details.votes.season && (
              <div className="flex flex-col gap-2">
                <h4 className="text-[12px] uppercase tracking-[0.14em] text-muted-foreground">
                  Najlepszy sezon
                </h4>
                <VoteBars items={details.votes.season} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reviews */}
      {details.reviews.length > 0 && (
        <div className="flex flex-col gap-3 p-4 md:p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-[20px]">Recenzje społeczności</h3>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {details.reviews.slice(0, 6).map((r, i) => (
              <ReviewCard i={i} key={i} text={r} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
