import "dotenv/config";
import { seedRelationalDatabase } from "../src/server/data/store.ts";

/**
 * Safe, non-destructive, idempotent seed script for your existing relational database.
 * Run AFTER executing db/migrations/001_track_question_banks.sql in your SQL editor.
 * Uses ON CONFLICT DO NOTHING (ignoreDuplicates: true) so existing records are never overwritten.
 */
async function main() {
  const result = await seedRelationalDatabase();
  console.log("Migration seed complete (existing rows preserved):", result);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
