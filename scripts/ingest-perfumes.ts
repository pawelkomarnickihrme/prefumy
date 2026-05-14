/**
 * Ingests the perfumy_json/ catalog into the Perfume table.
 *
 * For each JSON file it extracts a compact set of fields, builds a short
 * "searchText" blob, generates an embedding via the Vercel AI Gateway, and
 * upserts the row. Idempotent and resumable — already-ingested slugs are
 * skipped, so the script can be re-run after an interruption.
 *
 *   pnpm db:ingest                # ingest everything
 *   pnpm db:ingest --limit=500    # ingest only the first 500 new files
 *   pnpm db:ingest --batch=50     # tune embedding batch size
 *
 * Requires POSTGRES_URL and AI_GATEWAY_API_KEY (or Vercel OIDC) in .env.local.
 */
import { config } from "dotenv";

config({ path: ".env.local" });

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { embedMany } from "ai";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEmbeddingModel } from "../lib/ai/embeddings";
import { perfume } from "../lib/db/schema";

const PERFUME_DIR = join(process.cwd(), "perfumy_json");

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
  review?: string[];
};

// The catalog JSON's `review` field is the community comments array.
function extractComments(raw: RawPerfume): string[] {
  return (raw.review ?? []).map((r) => r.trim()).filter((r) => r.length > 0);
}

type Gender = "women" | "men" | "unisex";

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

async function main() {
  if (!process.env.POSTGRES_URL) {
    throw new Error("POSTGRES_URL is not set in .env.local");
  }

  const limit = parseArg("limit", Number.POSITIVE_INFINITY);
  const batchSize = parseArg("batch", 100);

  const client = postgres(process.env.POSTGRES_URL, { max: 1 });
  const db = drizzle(client);

  const existingRows = await db
    .select({ slug: perfume.slug })
    .from(perfume);
  const existing = new Set(existingRows.map((r) => r.slug));
  console.log(`Already ingested: ${existing.size}`);

  let files = (await readdir(PERFUME_DIR)).filter((f) => f.endsWith(".json"));
  files = files.filter((f) => !existing.has(f.replace(/\.json$/, "")));
  if (Number.isFinite(limit)) {
    files = files.slice(0, limit);
  }
  console.log(`Files to ingest: ${files.length} (batch size ${batchSize})`);

  let done = 0;
  let skipped = 0;

  for (let i = 0; i < files.length; i += batchSize) {
    const batch = files.slice(i, i + batchSize);
    const records: (typeof perfume.$inferInsert)[] = [];

    for (const file of batch) {
      try {
        const raw: RawPerfume = JSON.parse(
          await readFile(join(PERFUME_DIR, file), "utf8")
        );
        const slug = file.replace(/\.json$/, "");
        const gender = parseGender(raw.description);
        const topNotes = raw.notes?.topNotes ?? [];
        const heartNotes = raw.notes?.heartNotes ?? [];
        const baseNotes = raw.notes?.baseNotes ?? [];
        const allNotes = [
          ...new Set([...topNotes, ...heartNotes, ...baseNotes]),
        ];

        records.push({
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
        });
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

    const { embeddings } = await embedMany({
      model: getEmbeddingModel(),
      values: records.map((r) => r.searchText),
    });

    const rows = records.map((record, idx) => ({
      ...record,
      embedding: embeddings[idx],
    }));

    await db
      .insert(perfume)
      .values(rows)
      .onConflictDoNothing({ target: perfume.slug });

    done += rows.length;
    console.log(`Ingested ${done}/${files.length}`);
  }

  await client.end();
  console.log(`Done. Ingested ${done}, skipped ${skipped}.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
