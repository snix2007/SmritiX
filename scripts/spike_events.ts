import "dotenv/config";
import crypto from "node:crypto";
import { Geniffy } from "geniffy";
import {
  formatBatchEventLine,
  list_batch_events,
  record_batch_event,
  remove_student_from_batch,
  forget_batch_space,
} from "../src/memory/memory.ts";

/**
 * 5-line Event Counting Spike:
 * 1) Tests saving 5 near-identical EVENT lines with unique evtId + ISO timestamp via memories.add() -> memories.list().
 * 2) Tests saving 5 near-identical EVENT lines via verbatim Geniffy batch files (files.put) -> files.list()/files.get().
 * 3) Verifies deleting ONE student's events (files.deletePrefix + sources.deleteLabelled) drops exact count.
 * 4) Cleans up the spike space completely.
 */
async function runSpike() {
  const apiKey = process.env.GENIFFY_API_KEY?.trim();
  if (!apiKey) {
    console.log("SKIP: GENIFFY_API_KEY is not set in environment.");
    console.log("Design summary: SmritiX uses consolidated Geniffy verbatim files (/events/<studentCode>.txt) alongside semantic learning so exact counts never break from LLM deduplication, and removes one student's events via files.deletePrefix + sources.deleteLabelled.");
    process.exit(0);
  }

  const client = new Geniffy({ apiKey });
  const spikeCode = `spike_${Date.now()}`;
  const mem = client.space(`batch_${spikeCode}`);

  try {
    console.log("--- Part A: memories.add() with 5 near-identical EVENT lines ---");
    const sourceIds: string[] = [];
    for (let i = 1; i <= 5; i++) {
      const evtId = `evt_${crypto.randomBytes(4).toString("hex")}`;
      const line = formatBatchEventLine({
        evtId,
        timestamp: new Date(Date.now() + i * 1000).toISOString(),
        misconceptionId: "adds_denominators",
        topic: "Fractions",
        status: "open",
        studentCode: `STU-0${i}`,
      });
      const src = await mem.memories.add({
        text: line,
        title: `Batch event ${evtId}`,
        labels: { kind: "spike_mem", student_code: `STU-0${i}` },
      });
      sourceIds.push(src.id);
    }

    for (const sid of sourceIds) {
      await mem.sources.wait(sid, { timeoutMs: 60000 });
    }

    const listed = await mem.memories.list({ limit: 50 });
    const rawEventMatches = listed.memories.filter((m) =>
      m.text.includes("EVENT |"),
    );
    console.log(
      `memories.list() total=${listed.total}, unparaphrased EVENT lines=${rawEventMatches.length}/5`,
    );

    console.log("--- Part B: Consolidated verbatim Geniffy event files (/events/<studentCode>.txt) ---");
    for (let i = 1; i <= 5; i++) {
      await record_batch_event(spikeCode, {
        misconceptionId: "adds_denominators",
        topic: "Fractions",
        status: "open",
        studentCode: i <= 2 ? "STU-01" : `STU-0${i}`,
      });
    }

    const beforeEvents = await list_batch_events(spikeCode);
    console.log(`Exact verbatim batch events count=${beforeEvents.length}/5`);
    if (beforeEvents.length !== 5) {
      throw new Error(`Expected 5 verbatim events, got ${beforeEvents.length}`);
    }

    // Test removing ONE student (STU-01 had 2 events)
    await remove_student_from_batch(spikeCode, "STU-01");
    const afterEvents = await list_batch_events(spikeCode);
    console.log(
      `After removing STU-01 (2 events), remaining batch events=${afterEvents.length}/3`,
    );
    if (afterEvents.length !== 3) {
      throw new Error(`Expected 3 remaining events, got ${afterEvents.length}`);
    }

    console.log("SPIKE PASSED: Exact counts and single-student event deletion verified.");
  } finally {
    await forget_batch_space(spikeCode);
  }
}

runSpike().catch((err) => {
  console.error("Spike failed:", err);
  process.exit(1);
});
