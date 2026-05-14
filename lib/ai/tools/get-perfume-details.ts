import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tool } from "ai";
import { z } from "zod";

const PERFUME_DIR = resolve(process.cwd(), "perfumy_json");

// The catalog JSON files are the source of truth for the rich, community-sourced
// data (reviews, pros/cons, vote breakdowns) that never made it into the DB.
// The `slug` is the JSON filename without its extension — see scripts/ingest-perfumes.ts.
type RawPerfume = {
  perfumeName?: string;
  brand?: string;
  description?: string;
  rating?: number;
  ratingCount?: number;
  pros?: string[];
  cons?: string[];
  longevity?: Record<string, number | string>;
  sillage?: Record<string, number | string>;
  season?: Record<string, number | string>;
  timeOfDay?: Record<string, number | string>;
  valueForMoney?: Record<string, number | string>;
  review?: string[];
};

function topPick(votes?: Record<string, number | string>): string | null {
  if (!votes) {
    return null;
  }
  const mostVoted = votes.mostVoted;
  return typeof mostVoted === "string" ? mostVoted : null;
}

export const getPerfumeDetails = tool({
  description:
    "Fetch rich, community-sourced details about ONE specific perfume from the " +
    "catalog: real user reviews/comments, pros and cons, and vote breakdowns for " +
    "longevity, sillage, best season and time of day. Call this when the user " +
    "clicks a perfume card or asks to know more about a specific fragrance. " +
    "Use the `slug` from a perfume returned by `searchPerfumes`.",
  inputSchema: z.object({
    slug: z
      .string()
      .describe(
        "The exact slug of the perfume, as returned by the searchPerfumes tool."
      ),
  }),
  execute: async ({ slug }) => {
    try {
      const filePath = resolve(join(PERFUME_DIR, `${slug}.json`));

      // Guard against path traversal — the resolved path must stay inside the catalog dir.
      if (!filePath.startsWith(PERFUME_DIR + "/")) {
        return { error: "Invalid perfume slug." };
      }

      let raw: RawPerfume;
      try {
        raw = JSON.parse(await readFile(filePath, "utf8"));
      } catch {
        return {
          error:
            "No details found for that perfume. Make sure to use a slug from searchPerfumes.",
        };
      }

      const reviews = (raw.review ?? [])
        .map((r) => r.trim())
        .filter((r) => r.length > 0)
        .slice(0, 8);

      return {
        slug,
        name: raw.perfumeName ?? slug,
        brand: raw.brand ?? null,
        rating: typeof raw.rating === "number" ? raw.rating : null,
        ratingCount:
          typeof raw.ratingCount === "number" ? raw.ratingCount : null,
        pros: raw.pros ?? [],
        cons: raw.cons ?? [],
        longevity: topPick(raw.longevity),
        sillage: topPick(raw.sillage),
        season: topPick(raw.season),
        timeOfDay: topPick(raw.timeOfDay),
        valueForMoney: topPick(raw.valueForMoney),
        reviews,
      };
    } catch (error) {
      return {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load perfume details.",
      };
    }
  },
});
