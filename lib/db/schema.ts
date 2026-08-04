import type { InferSelectModel } from "drizzle-orm";
import {
  boolean,
  foreignKey,
  integer,
  json,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uuid,
  varchar,
  vector,
} from "drizzle-orm/pg-core";

export const user = pgTable("User", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  email: varchar("email", { length: 64 }).notNull(),
  password: varchar("password", { length: 64 }),
  name: text("name"),
  emailVerified: boolean("emailVerified").notNull().default(false),
  image: text("image"),
  isAnonymous: boolean("isAnonymous").notNull().default(false),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

export type User = InferSelectModel<typeof user>;

export const chat = pgTable("Chat", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  createdAt: timestamp("createdAt").notNull(),
  title: text("title").notNull(),
  userId: uuid("userId")
    .notNull()
    .references(() => user.id),
  visibility: varchar("visibility", { enum: ["public", "private"] })
    .notNull()
    .default("private"),
});

export type Chat = InferSelectModel<typeof chat>;

export const message = pgTable("Message_v2", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  chatId: uuid("chatId")
    .notNull()
    .references(() => chat.id),
  role: varchar("role").notNull(),
  parts: json("parts").notNull(),
  attachments: json("attachments").notNull(),
  createdAt: timestamp("createdAt").notNull(),
});

export type DBMessage = InferSelectModel<typeof message>;

export const vote = pgTable(
  "Vote_v2",
  {
    chatId: uuid("chatId")
      .notNull()
      .references(() => chat.id),
    messageId: uuid("messageId")
      .notNull()
      .references(() => message.id),
    isUpvoted: boolean("isUpvoted").notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.chatId, table.messageId] }),
  })
);

export type Vote = InferSelectModel<typeof vote>;

export const stream = pgTable(
  "Stream",
  {
    id: uuid("id").notNull().defaultRandom(),
    chatId: uuid("chatId").notNull(),
    createdAt: timestamp("createdAt").notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.id] }),
    chatRef: foreignKey({
      columns: [table.chatId],
      foreignColumns: [chat.id],
    }),
  })
);

export type Stream = InferSelectModel<typeof stream>;

// Perfume catalog — the RAG knowledge base the chat recommends from.
// Indexes (HNSW on embedding, GIN on allNotes) are created in the
// 0001_perfumes.sql migration since they need pgvector-specific operators.
export const perfume = pgTable("Perfume", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  brand: text("brand"),
  description: text("description"),
  imageUrl: text("imageUrl"),
  gender: varchar("gender", { enum: ["women", "men", "unisex"] }),
  rating: real("rating"),
  ratingCount: integer("ratingCount"),
  topNotes: text("topNotes").array(),
  heartNotes: text("heartNotes").array(),
  baseNotes: text("baseNotes").array(),
  allNotes: text("allNotes").array(),
  searchText: text("searchText").notNull(),
  embedding: vector("embedding", { dimensions: 1536 }),
  // Community-sourced review comments, moved out of the ~94k-file
  // perfumy_json/ dir so production doesn't read files at request time.
  // Populated by scripts/export-perfumes.ts.
  comments: text("comments").array(),
  // Full payload mirrored from perfumy_json/ — populated by
  // scripts/export-perfumes.ts so the runtime never reads the catalog files.
  similarPerfumes: json("similarPerfumes").$type<{ name: string }[]>(),
  recommendedPerfumes: json("recommendedPerfumes").$type<
    { name: string; brand?: string }[]
  >(),
  remindsMePerfumes: json("remindsMePerfumes").$type<
    { name: string; brand?: string }[]
  >(),
  pros: text("pros").array(),
  cons: text("cons").array(),
  longevity: json("longevity").$type<{
    veryWeak?: number;
    weak?: number;
    moderate?: number;
    longLasting?: number;
    eternal?: number;
    mostVoted?: string;
  }>(),
  genderVotes: json("genderVotes").$type<{
    female?: number;
    moreFemale?: number;
    unisex?: number;
    moreMale?: number;
    male?: number;
    mostVoted?: string;
  }>(),
  valueForMoney: json("valueForMoney").$type<{
    priceTooHigh?: number;
    overpriced?: number;
    fair?: number;
    goodQuality?: number;
    excellentQuality?: number;
    mostVoted?: string;
  }>(),
  season: json("season").$type<{
    winter?: number;
    spring?: number;
    summer?: number;
    fall?: number;
    mostVoted?: string;
  }>(),
  timeOfDay: json("timeOfDay").$type<{
    day?: number;
    night?: number;
    mostVoted?: string;
  }>(),
  sillage: json("sillage").$type<{
    intimate?: number;
    moderate?: number;
    strong?: number;
    enormous?: number;
    mostVoted?: string;
  }>(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
});

export type Perfume = InferSelectModel<typeof perfume>;
