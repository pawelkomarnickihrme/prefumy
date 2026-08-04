/**
 * Exports every key from perfumy_json/ into the Perfume table.
 *
 * The only way the catalog gets into Postgres: writes the full payload —
 * similar/recommended/remindsMe perfumes, pros, cons, longevity, gender votes,
 * value-for-money, season, time-of-day, sillage — inserting new slugs and
 * updating rows in place when they already exist.
 *
 * Embeddings are only generated for slugs that don't yet have a row, so this
 * script is cheap to re-run when the catalog changes.
 *
 *   pnpm db:export                    # export every JSON file
 *   pnpm db:export --limit=500        # export only the first 500
 *   pnpm db:export --offset=63400     # resume from this file index
 *   pnpm db:export --batch=50         # tune the embedding batch size
 *   pnpm db:export --only-missing     # skip slugs already in DB (insert only)
 *
 * Requires POSTGRES_URL and AI_GATEWAY_API_KEY (or Vercel OIDC) in .env.local.
 */
import { config } from "dotenv";

config({ path: ".env.local" });

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { embedMany } from "ai";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEmbeddingModel } from "../lib/ai/embeddings";
import { perfume } from "../lib/db/schema";

const PERFUME_DIR = join(process.cwd(), "perfumy_json");

type NamedPerfume = { name: string; brand?: string };

type VoteBlock = Record<string, number | string | undefined> & {
  mostVoted?: string;
};

type RawPerfume = {
  perfumeName?: string;
  brand?: string;
  description?: string;
  mainImageUrl?: string;
  rating?: number;
  ratingCount?: number;
  notes?: {
    topNotes?: string[];
    heartNotes?: string[];
    baseNotes?: string[];
  };
  similarPerfumes?: NamedPerfume[];
  recommendedPerfumes?: NamedPerfume[];
  remindsMePerfumes?: NamedPerfume[];
  pros?: string[];
  cons?: string[];
  longevity?: VoteBlock;
  gender?: VoteBlock;
  valueForMoney?: VoteBlock;
  season?: VoteBlock;
  timeOfDay?: VoteBlock;
  sillage?: VoteBlock;
  review?: string[];
};

type Gender = "women" | "men" | "unisex";

function parseFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

function parseArg(name: string, fallback: number): number {
  const arg = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (!arg) {
    return fallback;
  }
  const value = Number(arg.split("=")[1]);
  return Number.isFinite(value) ? value : fallback;
}

function parseGender(description?: string): Gender | null {
  if (!description) {
    return null;
  }
  const match = description.match(
    /fragrance for (women and men|men and women|women|men)/i
  );
  if (!match) {
    return null;
  }
  const phrase = match[1].toLowerCase();
  if (phrase.includes("and")) {
    return "unisex";
  }
  return phrase === "women" ? "women" : "men";
}

function cleanDescription(description?: string): string | null {
  if (!description) {
    return null;
  }
  return description.split(". Disclaimer:")[0].trim() || null;
}

function buildSearchText(
  raw: RawPerfume,
  gender: Gender | null,
  notes: string[]
): string {
  return [
    `${raw.perfumeName ?? "Unknown"} by ${raw.brand ?? "unknown brand"}`,
    gender ? `Intended for: ${gender}` : "",
    notes.length > 0 ? `Notes: ${notes.join(", ")}` : "",
    cleanDescription(raw.description) ?? "",
  ]
    .filter(Boolean)
    .join("\n");
}

function extractComments(raw: RawPerfume): string[] {
  return (raw.review ?? []).map((r) => r.trim()).filter((r) => r.length > 0);
}

type PerfumeRecord = typeof perfume.$inferInsert;

function buildRecord(slug: string, raw: RawPerfume): PerfumeRecord {
  const gender = parseGender(raw.description);
  const topNotes = raw.notes?.topNotes ?? [];
  const heartNotes = raw.notes?.heartNotes ?? [];
  const baseNotes = raw.notes?.baseNotes ?? [];
  const allNotes = [...new Set([...topNotes, ...heartNotes, ...baseNotes])];

  return {
    slug,
    name: raw.perfumeName ?? slug,
    brand: raw.brand ?? null,
    description: cleanDescription(raw.description),
    imageUrl: raw.mainImageUrl ?? null,
    gender,
    rating: typeof raw.rating === "number" ? raw.rating : null,
    ratingCount:
      typeof raw.ratingCount === "number" ? raw.ratingCount : null,
    topNotes,
    heartNotes,
    baseNotes,
    allNotes,
    searchText: buildSearchText(raw, gender, allNotes),
    comments: extractComments(raw),
    similarPerfumes: raw.similarPerfumes ?? null,
    recommendedPerfumes: raw.recommendedPerfumes ?? null,
    remindsMePerfumes: raw.remindsMePerfumes ?? null,
    pros: raw.pros ?? null,
    cons: raw.cons ?? null,
    longevity: raw.longevity ?? null,
    genderVotes: raw.gender ?? null,
    valueForMoney: raw.valueForMoney ?? null,
    season: raw.season ?? null,
    timeOfDay: raw.timeOfDay ?? null,
    sillage: raw.sillage ?? null,
  };
}

async function main() {
  if (!process.env.POSTGRES_URL) {
    throw new Error("POSTGRES_URL is not set in .env.local");
  }

  const limit = parseArg("limit", Number.POSITIVE_INFINITY);
  const offset = parseArg("offset", 0);
  const batchSize = parseArg("batch", 100);
  const onlyMissing = parseFlag("only-missing");

  const client = postgres(process.env.POSTGRES_URL, { max: 1 });
  const db = drizzle(client);

  const existingRows = await db.select({ slug: perfume.slug }).from(perfume);
  const existing = new Set(existingRows.map((r) => r.slug));
  console.log(`Already in DB: ${existing.size}`);

  let files = (await readdir(PERFUME_DIR))
    .filter((f) => f.endsWith(".json"))
    .sort();
  if (onlyMissing) {
    files = files.filter((f) => !existing.has(f.replace(/\.json$/, "")));
  }
  if (offset > 0) {
    files = files.slice(offset);
  }
  if (Number.isFinite(limit)) {
    files = files.slice(0, limit);
  }
  console.log(
    `Files to export: ${files.length} (offset ${offset}, batch size ${batchSize}, only-missing=${onlyMissing})`
  );

  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  for (let i = 0; i < files.length; i += batchSize) {
    const batch = files.slice(i, i + batchSize);
    const records: PerfumeRecord[] = [];

    for (const file of batch) {
      try {
        const raw: RawPerfume = JSON.parse(
          await readFile(join(PERFUME_DIR, file), "utf8")
        );
        records.push(buildRecord(file.replace(/\.json$/, ""), raw));
      } catch (error) {
        skipped++;
        console.warn(
          `  skip ${file}: ${error instanceof Error ? error.message : error}`
        );
      }
    }

    if (records.length === 0) {
      continue;
    }

    // Existing rows: bulk-update every mirrored field. Embedding stays
    // untouched since searchText hasn't changed.
    const toUpdate = records.filter((r) => existing.has(r.slug));
    for (const r of toUpdate) {
      await db
        .update(perfume)
        .set({
          name: r.name,
          brand: r.brand,
          description: r.description,
          imageUrl: r.imageUrl,
          gender: r.gender,
          rating: r.rating,
          ratingCount: r.ratingCount,
          topNotes: r.topNotes,
          heartNotes: r.heartNotes,
          baseNotes: r.baseNotes,
          allNotes: r.allNotes,
          searchText: r.searchText,
          comments: r.comments,
          similarPerfumes: r.similarPerfumes,
          recommendedPerfumes: r.recommendedPerfumes,
          remindsMePerfumes: r.remindsMePerfumes,
          pros: r.pros,
          cons: r.cons,
          longevity: r.longevity,
          genderVotes: r.genderVotes,
          valueForMoney: r.valueForMoney,
          season: r.season,
          timeOfDay: r.timeOfDay,
          sillage: r.sillage,
        })
        .where(sql`${perfume.slug} = ${r.slug}`);
      updated++;
    }

    // New rows: embed + insert in one shot.
    const toInsert = records.filter((r) => !existing.has(r.slug));
    if (toInsert.length > 0) {
      const { embeddings } = await embedMany({
        model: getEmbeddingModel(),
        values: toInsert.map((r) => r.searchText),
      });
      const rows = toInsert.map((r, idx) => ({
        ...r,
        embedding: embeddings[idx],
      }));
      await db
        .insert(perfume)
        .values(rows)
        .onConflictDoNothing({ target: perfume.slug });
      for (const r of toInsert) {
        existing.add(r.slug);
      }
      inserted += rows.length;
    }

    console.log(
      `Progress ${Math.min(i + batchSize, files.length)}/${files.length} — inserted ${inserted}, updated ${updated}, skipped ${skipped}`
    );
  }

  await client.end();
  console.log(
    `Done. Inserted ${inserted}, updated ${updated}, skipped ${skipped}.`
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
