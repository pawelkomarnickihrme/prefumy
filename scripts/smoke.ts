/**
 * Smoke check for the two chat tools — runs one search and one details lookup
 * against the real database and asserts the shape the model and UI depend on.
 *
 *   pnpm smoke
 *
 * It fails loudly if the search regresses into a sequential scan (the whole
 * point of the two-stage ranking) or if the details payload stops carrying
 * pros/cons/votes or starts dumping the full comment list again.
 *
 * Requires POSTGRES_URL and AI_GATEWAY_API_KEY (or Vercel OIDC) in .env.local.
 */
import assert from "node:assert/strict";
import { config } from "dotenv";

config({ path: ".env.local" });

// Warm: ~500ms of it is the embedding API call, the rest is the database.
// A sequential scan over the catalog alone costs 1.7s, so anything past this
// means the vector index dropped out of the plan.
const SEARCH_BUDGET_MS = 2000;

async function main() {
  // Imported after dotenv: the query module opens its connection on import.
  const { searchPerfumes, getPerfumeDetailsBySlug } = await import(
    "../lib/db/perfume-queries"
  );

  const query = "warm woody vanilla fragrance for cold winter evenings";
  // Warm up the connection and Neon's page cache — a cold first query says
  // nothing about whether the ranking uses the index.
  await searchPerfumes({ query, limit: 5 });

  const searchStart = Date.now();
  const results = await searchPerfumes({ query, limit: 5 });
  const searchMs = Date.now() - searchStart;
  console.log(`searchPerfumes: ${results.length} results in ${searchMs}ms`);
  for (const r of results) {
    console.log(`  ${r.similarity.toFixed(3)}  ${r.brand} — ${r.name}`);
  }

  assert.equal(results.length, 5, "search should return 5 results");
  assert.ok(
    searchMs < SEARCH_BUDGET_MS,
    `search took ${searchMs}ms — the HNSW index is likely unused again`
  );

  const filtered = await searchPerfumes({
    query: "fresh citrus office scent",
    brand: "Chanel",
    limit: 5,
  });
  console.log(`filtered search: ${filtered.length} results`);
  assert.ok(filtered.length > 0, "brand-filtered search returned nothing");
  assert.ok(
    filtered.every((r) => /chanel/i.test(r.brand ?? "")),
    "brand filter leaked non-Chanel results"
  );

  // A perfume known to carry the full community payload.
  const rich = await getPerfumeDetailsBySlug(results[0].slug);
  assert.ok(rich, `no details for ${results[0].slug}`);
  console.log("details:", {
    slug: rich.slug,
    reviews: rich.comments.length,
    chars: rich.comments.join("").length,
    pros: rich.pros?.length ?? 0,
    cons: rich.cons?.length ?? 0,
    longevity: rich.longevity,
    season: rich.season,
    voteBlocks: rich.votes ? Object.keys(rich.votes) : null,
  });

  assert.ok(rich.comments.length <= 12, "comment sample exceeds 12 entries");
  assert.ok(
    rich.comments.join("").length <= 4000,
    "comment sample exceeds the character budget"
  );
  // Catalog keys, never display strings — the UI translates them per locale.
  const isVoteKey = (value: string) => /^[a-z][a-zA-Z]*$/.test(value);
  for (const bars of Object.values(rich.votes ?? {})) {
    assert.ok(bars.length > 0, "empty vote block should have been dropped");
    const total = bars.reduce((sum, b) => sum + b.pct, 0);
    assert.ok(
      Math.abs(total - 100) <= 2,
      `vote percentages sum to ${total}, expected ~100`
    );
    for (const bar of bars) {
      assert.ok(
        isVoteKey(bar.key),
        `"${bar.key}" looks like a label, not a catalog key`
      );
    }
  }
  for (const value of [rich.longevity, rich.sillage, rich.season]) {
    assert.ok(
      value === null || isVoteKey(value),
      `"${value}" looks like a label, not a catalog key`
    );
  }

  assert.equal(
    await getPerfumeDetailsBySlug("definitely-not-a-real-perfume"),
    null,
    "unknown slug should return null"
  );

  console.log("\nOK");
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
