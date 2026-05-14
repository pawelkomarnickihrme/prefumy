/**
 * Backfills the Perfume.comments column for rows ingested before the column
 * existed. For each perfume whose `comments` is still NULL, it reads the
 * matching perfumy_json/{slug}.json file, extracts the `review` array and
 * updates the row. Idempotent — rows that already have comments are skipped,
 * so the script can be re-run after an interruption.
 *
 *   pnpm db:backfill-comments                # backfill everything missing
 *   pnpm db:backfill-comments --limit=500    # backfill only the first 500
 *
 * Requires POSTGRES_URL in .env.local.
 */
import { config } from "dotenv";

config({ path: ".env.local" });

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { eq, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { perfume } from "../lib/db/schema";

const PERFUME_DIR = join(process.cwd(), "perfumy_json");

type RawPerfume = {
  review?: string[];
};

function extractComments(raw: RawPerfume): string[] {
  return (raw.review ?? []).map((r) => r.trim()).filter((r) => r.length > 0);
}

function parseArg(name: string, fallback: number): number {
  const arg = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (!arg) {
    return fallback;
  }
  const value = Number(arg.split("=")[1]);
  return Number.isFinite(value) ? value : fallback;
}

async function main() {
  if (!process.env.POSTGRES_URL) {
    throw new Error("POSTGRES_URL is not set in .env.local");
  }

  const limit = parseArg("limit", Number.POSITIVE_INFINITY);

  const client = postgres(process.env.POSTGRES_URL, { max: 1 });
  const db = drizzle(client);

  let rows = await db
    .select({ slug: perfume.slug })
    .from(perfume)
    .where(isNull(perfume.comments));
  if (Number.isFinite(limit)) {
    rows = rows.slice(0, limit);
  }
  console.log(`Rows missing comments: ${rows.length}`);

  let done = 0;
  let skipped = 0;

  for (const { slug } of rows) {
    try {
      const raw: RawPerfume = JSON.parse(
        await readFile(join(PERFUME_DIR, `${slug}.json`), "utf8")
      );
      await db
        .update(perfume)
        .set({ comments: extractComments(raw) })
        .where(eq(perfume.slug, slug));
      done++;
      if (done % 500 === 0) {
        console.log(`Backfilled ${done}/${rows.length}`);
      }
    } catch (error) {
      skipped++;
      console.warn(
        `  skip ${slug}: ${error instanceof Error ? error.message : error}`
      );
    }
  }

  await client.end();
  console.log(`Done. Backfilled ${done}, skipped ${skipped}.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
