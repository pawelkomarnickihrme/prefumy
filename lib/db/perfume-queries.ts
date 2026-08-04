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

// The popularity boost can only be applied AFTER the vector index has done its
// job: HNSW is used only when ORDER BY is the bare distance operator, so
// ranking by `similarity + popularity` in one query degrades into a sequential
// scan over ~94k vectors (measured: 1.7s warm, 34s cold). Instead the index
// picks this many nearest candidates and the boost re-ranks just those
// (measured: ~90ms unfiltered, ~220ms with a brand filter).
const CANDIDATE_POOL = 200;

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

  const distance = cosineDistance(perfume.embedding, embedding);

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

  const candidates = db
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
      similarity: sql<number>`1 - (${distance})`.as("similarity"),
    })
    .from(perfume)
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(distance)
    .limit(CANDIDATE_POOL)
    .as("candidates");

  const score = sql<number>`${candidates.similarity} + ${POPULARITY_WEIGHT} * ln(1 + coalesce(${candidates.ratingCount}, 0))`;

  return await db.transaction(async (tx) => {
    // Filters are applied inside the index scan, so a narrow one (a single
    // brand, a rare note) could otherwise exhaust the candidate pool before
    // finding `limit` matches. Iterative scan keeps pulling from the index
    // until the pool is filled; relaxed_order is the cheaper of the two modes
    // and the re-ranking below reorders the results anyway.
    await tx.execute(sql`SET LOCAL hnsw.iterative_scan = relaxed_order`);

    return await tx
      .select({
        slug: candidates.slug,
        name: candidates.name,
        brand: candidates.brand,
        description: candidates.description,
        imageUrl: candidates.imageUrl,
        gender: candidates.gender,
        rating: candidates.rating,
        ratingCount: candidates.ratingCount,
        topNotes: candidates.topNotes,
        heartNotes: candidates.heartNotes,
        baseNotes: candidates.baseNotes,
        similarity: candidates.similarity,
      })
      .from(candidates)
      .where(gt(candidates.similarity, 0.1))
      .orderBy(desc(score))
      .limit(Math.min(limit, 20));
  });
}

export type VoteBar = { label: string; pct: number };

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
  pros: string[] | null;
  cons: string[] | null;
  longevity: string | null;
  sillage: string | null;
  season: string | null;
  timeOfDay: string | null;
  valueForMoney: string | null;
  votes: {
    longevity?: VoteBar[];
    sillage?: VoteBar[];
    season?: VoteBar[];
  } | null;
};

// The whole tool payload goes into the model's context on every card click.
// Perfumes carry 25 comments / ~12k characters on average and up to 210 /
// ~170k, so the catalog is sampled rather than dumped.
const MAX_COMMENTS = 12;
const MAX_COMMENT_CHARS = 4000;

// The catalog stores vote blocks keyed in English; the UI is Polish.
const VOTE_LABELS = {
  longevity: {
    veryWeak: "Bardzo słaba",
    weak: "Słaba",
    moderate: "Umiarkowana",
    longLasting: "Długotrwała",
    eternal: "Wieczna",
  },
  sillage: {
    intimate: "Intymny",
    moderate: "Umiarkowany",
    strong: "Silny",
    enormous: "Ogromny",
  },
  season: {
    winter: "Zima",
    spring: "Wiosna",
    summer: "Lato",
    fall: "Jesień",
  },
  timeOfDay: {
    day: "Dzień",
    night: "Noc",
  },
  valueForMoney: {
    priceTooHigh: "Za drogie",
    overpriced: "Przepłacone",
    fair: "Uczciwa cena",
    goodQuality: "Dobra jakość",
    excellentQuality: "Świetna jakość",
  },
} as const;

type VoteBlock = Record<string, unknown> | null | undefined;

// Blocks hold per-option counts (percentages for season/timeOfDay — the shares
// come out the same either way) plus `mostVoted`. Perfumes nobody voted on are
// stored as `{}`, which becomes null here so the UI hides the section instead
// of drawing empty bars, and the model has nothing to invent from.
function voteBars(
  block: VoteBlock,
  labels: Record<string, string>
): VoteBar[] | null {
  if (!block) {
    return null;
  }
  const counts = Object.keys(labels).map((key) => Number(block[key]) || 0);
  const total = counts.reduce((sum, n) => sum + n, 0);
  if (total <= 0) {
    return null;
  }
  return Object.values(labels).map((label, i) => ({
    label,
    pct: Math.round((counts[i] / total) * 100),
  }));
}

function topVote(block: VoteBlock, labels: Record<string, string>): string | null {
  const key = block?.mostVoted;
  return typeof key === "string" ? (labels[key] ?? null) : null;
}

function sampleComments(comments: string[] | null): string[] {
  const sampled: string[] = [];
  let chars = 0;
  for (const comment of comments ?? []) {
    if (chars + comment.length > MAX_COMMENT_CHARS) {
      break;
    }
    sampled.push(comment);
    chars += comment.length;
  }
  return sampled;
}

// Details for a single perfume — comments, pros/cons and community vote
// breakdowns all read from the Perfume row instead of the perfumy_json/ files
// so it works in production.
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
      comments: sql<
        string[] | null
      >`${perfume.comments}[1:${sql.raw(String(MAX_COMMENTS))}]`,
      pros: perfume.pros,
      cons: perfume.cons,
      longevity: perfume.longevity,
      sillage: perfume.sillage,
      season: perfume.season,
      timeOfDay: perfume.timeOfDay,
      valueForMoney: perfume.valueForMoney,
    })
    .from(perfume)
    .where(eq(perfume.slug, slug))
    .limit(1);

  const row = rows[0];
  if (!row) {
    return null;
  }

  const votes = {
    longevity: voteBars(row.longevity, VOTE_LABELS.longevity),
    sillage: voteBars(row.sillage, VOTE_LABELS.sillage),
    season: voteBars(row.season, VOTE_LABELS.season),
  };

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
    comments: sampleComments(row.comments),
    pros: row.pros?.length ? row.pros : null,
    cons: row.cons?.length ? row.cons : null,
    longevity: topVote(row.longevity, VOTE_LABELS.longevity),
    sillage: topVote(row.sillage, VOTE_LABELS.sillage),
    season: topVote(row.season, VOTE_LABELS.season),
    timeOfDay: topVote(row.timeOfDay, VOTE_LABELS.timeOfDay),
    valueForMoney: topVote(row.valueForMoney, VOTE_LABELS.valueForMoney),
    votes: Object.values(votes).some(Boolean)
      ? {
          ...(votes.longevity && { longevity: votes.longevity }),
          ...(votes.sillage && { sillage: votes.sillage }),
          ...(votes.season && { season: votes.season }),
        }
      : null,
  };
}
