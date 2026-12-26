import { formatIstDateTime, type Lang } from "./i18n";

export interface FriendlyMemoryEntry {
  kind: "attempt" | "mastered" | "note";
  topic?: string;
  question?: string;
  answer?: string;
  reasoning?: string;
  mistake?: string;
  outcome?: "correct" | "incorrect" | "mastered";
  status?: "open" | "improving" | "mastered";
  streak?: string;
  dateLabel?: string;
  text: string;
}

const EMPTY_FALLBACK_RE = /^nothing is known about this user yet\.?$/i;

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function stripTechnicalNoise(raw: string): string {
  return raw
    .replace(/\bATTEMPT\s*\|\s*/gi, "")
    .replace(/\bevt_[a-f0-9]+\s*\|\s*/gi, "")
    .replace(/\[qid:[^\]]+\]\s*\|?\s*/gi, "")
    .replace(/\[[a-z0-9_]+(?:_[a-z0-9_]+)+\]/gi, "")
    .replace(/\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z\s*\|?\s*/g, "")
    .replace(/\s*is resolved and must not be drilled as open\.?/gi, ".")
    .replace(/\bmust not be drilled as open\.?/gi, "")
    .replace(/\s*\|\s*/g, " · ")
    .replace(/\s{2,}/g, " ")
    .replace(/^[·\-\s]+/, "")
    .replace(/[·\s]+$/, "")
    .replace(/\s+\./g, ".")
    .trim();
}

function formatIsoToIst(rawIso: string): string | undefined {
  const parsed = new Date(rawIso.trim());
  if (Number.isNaN(parsed.getTime())) return undefined;
  return formatIstDateTime(rawIso.trim());
}

export function parseMemoryEntry(raw: string, lang: Lang): FriendlyMemoryEntry {
  const input = (raw || "").trim();
  if (!input) {
    return { kind: "note", text: "" };
  }

  // Case 1: Pipe-separated attempt record ("ATTEMPT | evt_... | ISO | [qid:...] | Topic: ... | ...")
  if (/\bATTEMPT\s*\|/i.test(input) || (/\|/.test(input) && /Topic:\s*/i.test(input))) {
    const parts = input.split("|").map((p) => p.trim()).filter(Boolean);
    let topic: string | undefined;
    let question: string | undefined;
    let answer: string | undefined;
    let reasoning: string | undefined;
    let outcome: "correct" | "incorrect" | "mastered" | undefined;
    let status: "open" | "improving" | "mastered" | undefined;
    let streak: string | undefined;
    let mistake: string | undefined;
    let dateLabel: string | undefined;

    for (const part of parts) {
      if (/^ATTEMPT$/i.test(part)) continue;
      if (/^evt_[a-f0-9]+$/i.test(part)) continue;
      if (/^\[qid:[^\]]+\]$/i.test(part)) continue;

      if (/^\d{4}-\d{2}-\d{2}T/.test(part)) {
        dateLabel = formatIsoToIst(part);
        continue;
      }

      const topicMatch = part.match(/^Topic:\s*(.+)$/i);
      if (topicMatch) {
        topic = topicMatch[1].trim();
        continue;
      }

      const qMatch = part.match(/^Question:\s*(.+)$/i);
      if (qMatch) {
        question = qMatch[1].trim();
        continue;
      }

      const ansMatch = part.match(/^Student answered:\s*(.+)$/i);
      if (ansMatch) {
        answer = unquote(ansMatch[1]);
        continue;
      }

      const reasonMatch = part.match(/^Student reasoning:\s*(.+)$/i);
      if (reasonMatch) {
        reasoning = unquote(reasonMatch[1]);
        continue;
      }

      const outcomeMatch = part.match(/^Outcome:\s*(.+)$/i);
      if (outcomeMatch) {
        const val = outcomeMatch[1].trim().toLowerCase();
        if (val.startsWith("correct")) outcome = "correct";
        else if (val.startsWith("incorrect") || val.startsWith("wrong")) outcome = "incorrect";
        continue;
      }

      const statusMatch = part.match(
        /^Diagnosed misconception status\s*(?:\[[^\]]+\]\s*)?\(([^)]+)\)\s*:\s*(open|improving|mastered)(?:\s*\(streak\s*([^)]+)\))?\.?$/i,
      );
      if (statusMatch) {
        mistake = statusMatch[1].trim();
        status = statusMatch[2].toLowerCase() as "open" | "improving" | "mastered";
        streak = statusMatch[3]?.trim();
        if (status === "mastered") outcome = "mastered";
        continue;
      }

      const diagMatch = part.match(
        /^Diagnosed misconception\s*(?:\[[^\]]+\])?\s*:\s*(.+?)\.?$/i,
      );
      if (diagMatch) {
        mistake = diagMatch[1].trim().replace(/\.$/, "");
        status = status || "open";
        continue;
      }
    }

    if (topic || mistake || question) {
      let summaryText = "";
      if (outcome === "mastered" || status === "mastered") {
        summaryText = mistake
          ? lang === "bn"
            ? `"${mistake}" বিষয়টি তুমি এখন আয়ত্ত করেছো।`
            : `You mastered: ${mistake}.`
          : lang === "bn"
            ? "এই ধারণাটি তুমি এখন আয়ত্ত করেছো।"
            : "You mastered this concept.";
      } else if (outcome === "correct") {
        summaryText = mistake
          ? lang === "bn"
            ? `সঠিক উত্তর! অগ্রগতি: ${mistake}${streak ? ` (${streak})` : ""}।`
            : `Got it right! Improving on: ${mistake}${streak ? ` (${streak})` : ""}.`
          : lang === "bn"
            ? "এই প্রশ্নের উত্তর সঠিক হয়েছে।"
            : "Answered correctly.";
      } else if (mistake) {
        summaryText =
          lang === "bn"
            ? `যেখানে সমস্যা হয়েছিল: ${mistake}`
            : `Practice focus: ${mistake}.`;
      } else {
        summaryText = stripTechnicalNoise(input);
      }

      return {
        kind: outcome === "mastered" || status === "mastered" ? "mastered" : "attempt",
        topic,
        question,
        answer,
        reasoning,
        mistake,
        outcome: outcome || (status === "mastered" ? "mastered" : undefined),
        status: status || (outcome === "incorrect" ? "open" : outcome === "correct" ? "improving" : undefined),
        streak,
        dateLabel,
        text: summaryText,
      };
    }
  }

  // Case 2: Mastered correction note
  const masteredMatch = input.match(
    /^Mastered(?:\s+on\s+([^:]+?))?(?:\s+after\s+[^:]+?)?:\s*diagnosed misconception\s*"([^"]+)"\s*in\s*([^.,]+?)(?:\s+is resolved.*)?$/i,
  );
  if (masteredMatch) {
    const datePart = masteredMatch[1]?.trim();
    const mistake = masteredMatch[2].trim();
    const topic = masteredMatch[3].trim();
    return {
      kind: "mastered",
      topic,
      mistake,
      outcome: "mastered",
      status: "mastered",
      dateLabel: datePart,
      text:
        lang === "bn"
          ? `"${mistake}" বিষয়টি তুমি এখন আয়ত্ত করেছো।`
          : `You mastered: ${mistake}.`,
    };
  }

  // Case 3: General freeform student note or paraphrased memory sentence
  const cleaned = stripTechnicalNoise(
    input.replace(/^diagnosed misconception(?:\s+status)?\s*:\s*/i, ""),
  );
  return {
    kind: /\bmastered\b/i.test(cleaned) ? "mastered" : "note",
    status: /\bmastered\b/i.test(cleaned) ? "mastered" : undefined,
    text: cleaned || input,
  };
}

function entryToFriendlySentence(entry: FriendlyMemoryEntry, lang: Lang): string {
  if (!entry.text) return "";
  if (entry.kind === "attempt" || entry.kind === "mastered") {
    const parts: string[] = [];
    if (entry.topic) {
      parts.push(entry.topic);
    }
    if (entry.dateLabel) {
      parts.push(entry.dateLabel);
    }
    const prefix = parts.length > 0 ? `${parts.join(" · ")} — ` : "";
    if (entry.answer && entry.kind === "attempt") {
      const answerNote =
        lang === "bn"
          ? ` (তোমার উত্তর: ${entry.answer})`
          : ` (Your answer: ${entry.answer})`;
      return `${prefix}${entry.text}${answerNote}`;
    }
    return `${prefix}${entry.text}`;
  }
  return entry.text;
}

export function formatMemorySummaryLines(
  rawText: string | undefined | null,
  lang: Lang,
): string[] {
  const input = (rawText || "").trim();
  if (!input || EMPTY_FALLBACK_RE.test(input)) {
    return [];
  }

  // Split by newlines or separate embedded ATTEMPT records cleanly
  const normalized = input.replace(/([^\n])\s+(?=ATTEMPT\s*\|)/gi, "$1\n");
  const rawLines = normalized
    .split(/\n+/)
    .map((line) => line.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const result: string[] = [];

  for (const line of rawLines) {
    if (EMPTY_FALLBACK_RE.test(line)) continue;
    // Skip noisy technical headers produced by recall wrappers
    if (/^(stored memories|raw memories|memory log|records?|source):?$/i.test(line)) {
      continue;
    }

    const parsed = parseMemoryEntry(line, lang);
    const sentence = entryToFriendlySentence(parsed, lang).trim();
    if (!sentence) continue;

    const dedupeKey = sentence.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    result.push(sentence);
  }

  return result;
}
