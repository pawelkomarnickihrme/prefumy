ALTER TABLE "Perfume" ADD COLUMN IF NOT EXISTS "similarPerfumes" json;
--> statement-breakpoint
ALTER TABLE "Perfume" ADD COLUMN IF NOT EXISTS "recommendedPerfumes" json;
--> statement-breakpoint
ALTER TABLE "Perfume" ADD COLUMN IF NOT EXISTS "remindsMePerfumes" json;
--> statement-breakpoint
ALTER TABLE "Perfume" ADD COLUMN IF NOT EXISTS "pros" text[];
--> statement-breakpoint
ALTER TABLE "Perfume" ADD COLUMN IF NOT EXISTS "cons" text[];
--> statement-breakpoint
ALTER TABLE "Perfume" ADD COLUMN IF NOT EXISTS "longevity" json;
--> statement-breakpoint
ALTER TABLE "Perfume" ADD COLUMN IF NOT EXISTS "genderVotes" json;
--> statement-breakpoint
ALTER TABLE "Perfume" ADD COLUMN IF NOT EXISTS "valueForMoney" json;
--> statement-breakpoint
ALTER TABLE "Perfume" ADD COLUMN IF NOT EXISTS "season" json;
--> statement-breakpoint
ALTER TABLE "Perfume" ADD COLUMN IF NOT EXISTS "timeOfDay" json;
--> statement-breakpoint
ALTER TABLE "Perfume" ADD COLUMN IF NOT EXISTS "sillage" json;
