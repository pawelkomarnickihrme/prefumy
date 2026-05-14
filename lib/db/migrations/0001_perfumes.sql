CREATE EXTENSION IF NOT EXISTS vector;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "Perfume" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"brand" text,
	"description" text,
	"imageUrl" text,
	"gender" varchar,
	"rating" real,
	"ratingCount" integer,
	"topNotes" text[],
	"heartNotes" text[],
	"baseNotes" text[],
	"allNotes" text[],
	"searchText" text NOT NULL,
	"embedding" vector(1536),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "Perfume_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "perfume_embedding_idx" ON "Perfume" USING hnsw ("embedding" vector_cosine_ops);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "perfume_all_notes_idx" ON "Perfume" USING gin ("allNotes");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "perfume_brand_idx" ON "Perfume" ("brand");
