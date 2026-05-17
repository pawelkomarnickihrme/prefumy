import "server-only";

import { embed } from "ai";
import {
  and,
  arrayOverlaps,
  cosineDistance,
  desc,
  eq,
  gt,
  ilike,
  not,
  type SQL,
  sql,
} from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEmbeddingModel } from "@/lib/ai/embeddings";
import { perfume } from "./schema";

const client = postgres(process.env.POSTGRES_URL ?? "");
const db = drizzle(client);

export type PerfumeSearchParams = {
  query: string;
  brand?: string;
  gender?: "women" | "men" | "unisex";
  notes?: string[];
  excludeNames?: string[];
  limit?: number;
};

export type PerfumeSearchResult = {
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

// How much catalog popularity (number of ratings) influences ranking.
// Final score = cosine_similarity + POPULARITY_WEIGHT * ln(1 + ratingCount).
// similarity is 0..1; ln(1 + ratingCount) is ~0 for unrated perfumes and
// ~10 for the most-reviewed ones, so 0.05 lets a very popular fragrance
// gain ~0.5 — enough to win among comparable matches without letting an
// irrelevant blockbuster outrank a strong semantic hit.
const POPULARITY_WEIGHT = 0.05;

// Hybrid retrieval: semantic vector search over the catalog, narrowed by
// optional structured filters (brand / gender / required notes). Users think
// in categories, so the SQL filters matter as much as the embedding ranking.
export async function searchPerfumes({
  query,
  brand,
  gender,
  notes,
  excludeNames,
  limit = 5,
}: PerfumeSearchParams): Promise<PerfumeSearchResult[]> {
  const { embedding } = await embed({
    model: getEmbeddingModel(),
    value: query,
  });

  const similarity = sql<number>`1 - (${cosineDistance(perfume.embedding, embedding)})`;
  const popularity = sql<number>`ln(1 + coalesce(${perfume.ratingCount}, 0))`;
  const score = sql<number>`${similarity} + ${POPULARITY_WEIGHT} * ${popularity}`;

  const filters: SQL[] = [];
  if (brand) {
    filters.push(ilike(perfume.brand, `%${brand}%`));
  }
  if (gender) {
    filters.push(eq(perfume.gender, gender));
  }
  if (notes && notes.length > 0) {
    filters.push(arrayOverlaps(perfume.allNotes, notes));
  }
  // When the user asks for fragrances similar to a reference perfume, the LLM
  // passes the reference name(s) here so all variants (EDT/EDP/Parfum,
  // limited editions, reissues) are excluded — otherwise semantic similarity
  // surfaces them as the top results since their descriptions and notes are
  // nearly identical to the reference.
  if (excludeNames && excludeNames.length > 0) {
    for (const name of excludeNames) {
      const trimmed = name.trim();
      if (trimmed) {
        filters.push(not(ilike(perfume.name, `%${trimmed}%`)));
      }
    }
  }

  const rows = await db
    .select({
      slug: perfume.slug,
      name: perfume.name,
      brand: perfume.brand,
      description: perfume.description,
      imageUrl: perfume.imageUrl,
      gender: perfume.gender,
      rating: perfume.rating,
      ratingCount: perfume.ratingCount,
      topNotes: perfume.topNotes,
      heartNotes: perfume.heartNotes,
      baseNotes: perfume.baseNotes,
      similarity,
    })
    .from(perfume)
    .where(
      filters.length > 0
        ? and(gt(similarity, 0.1), ...filters)
        : gt(similarity, 0.1)
    )
    .orderBy(desc(score))
    .limit(Math.min(limit, 20));

  return rows;
}

export type PerfumeDetailsResult = {
  slug: string;
  name: string;
  brand: string | null;
  description: string | null;
  imageUrl: string | null;
  rating: number | null;
  ratingCount: number | null;
  topNotes: string[] | null;
  heartNotes: string[] | null;
  baseNotes: string[] | null;
  comments: string[];
};

// Details for a single perfume, including the community comments read from
// the Perfume.comments column instead of the perfumy_json/ files so it
// works in production.
export async function getPerfumeDetailsBySlug(
  slug: string
): Promise<PerfumeDetailsResult | null> {
  const rows = await db
    .select({
      slug: perfume.slug,
      name: perfume.name,
      brand: perfume.brand,
      description: perfume.description,
      imageUrl: perfume.imageUrl,
      rating: perfume.rating,
      ratingCount: perfume.ratingCount,
      topNotes: perfume.topNotes,
      heartNotes: perfume.heartNotes,
      baseNotes: perfume.baseNotes,
      comments: perfume.comments,
    })
    .from(perfume)
    .where(eq(perfume.slug, slug))
    .limit(1);

  const row = rows[0];
  if (!row) {
    return null;
  }

  return {
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    description: row.description,
    imageUrl: row.imageUrl,
    rating: row.rating,
    ratingCount: row.ratingCount,
    topNotes: row.topNotes,
    heartNotes: row.heartNotes,
    baseNotes: row.baseNotes,
    comments: row.comments ?? [],
  };
}
