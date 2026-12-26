import { extractText } from "unpdf";

export interface ParsedDraftOption {
  id: string;
  text: string;
}

export interface ParsedDraftQuestion {
  tempId: string;
  sourceNumber: string;
  pageNumber: number;
  prompt: string;
  options: ParsedDraftOption[];
  correctOptionId: string;
  explanation: string;
  hasDiagram: boolean;
  diagramDescription: string;
  diagramVerified: boolean;
  confidence: "high" | "medium" | "low";
  notes: string;
  reviewFlags: string[];
}

export interface PageCoverageSummary {
  pageNumber: number;
  foundCount: number;
  questionNumbers: string[];
  hasDiagrams: boolean;
}

export interface CoverageReport {
  extractedCount: number;
  expectedTotal: number | null;
  detectedNumbers: string[];
  missingNumbers: number[];
  duplicateNumbers: number[];
  diagramCount: number;
  unverifiedDiagramCount: number;
  lowConfidenceCount: number;
  pageSummaries: PageCoverageSummary[];
  warnings: string[];
}

export interface PdfInspectionResult {
  totalPages: number;
  pageTexts: string[];
  mergedText: string;
  totalChars: number;
  avgCharsPerPage: number;
  isLikelyScanned: boolean;
  mentionsDiagrams: boolean;
}

export interface QuestionParseResult {
  extractedChars: number;
  questions: ParsedDraftQuestion[];
  warnings: string[];
  coverage: CoverageReport;
}

const DIAGRAM_KEYWORDS_RE =
  /\b(shown in (?:the )?(?:figure|fig|diagram|graph|circuit|chart|image|table)|given (?:figure|fig|diagram|graph|circuit|table)|refer to (?:the )?(?:figure|fig|diagram|graph)|in the (?:adjacent|following|above|below) (?:figure|fig|diagram|graph|circuit)|as shown below|as shown above|structural formula|circuit diagram|ray diagram)\b/i;

export function detectDiagramMention(text: string): boolean {
  return DIAGRAM_KEYWORDS_RE.test(text);
}

export function validateDraftQuestion(q: {
  prompt: string;
  options: ParsedDraftOption[];
  correctOptionId: string;
  hasDiagram?: boolean;
  diagramDescription?: string;
  diagramVerified?: boolean;
  confidence?: "high" | "medium" | "low";
}): string[] {
  const flags: string[] = [];
  const cleanPrompt = q.prompt.trim();
  if (cleanPrompt.length < 5) {
    flags.push("Question text is too short.");
  }

  const cleanOptions = q.options.filter((o) => o.text.trim().length > 0);
  if (cleanOptions.length < 2) {
    flags.push("Needs at least 2 answer choices.");
  } else if (cleanOptions.length > 4) {
    flags.push("Keep at most 4 answer choices.");
  }

  const seen = new Set<string>();
  let hasDuplicate = false;
  for (const opt of cleanOptions) {
    const key = opt.text.trim().toLowerCase();
    if (seen.has(key)) {
      hasDuplicate = true;
      break;
    }
    seen.add(key);
  }
  if (hasDuplicate) {
    flags.push("Duplicate answer choices found.");
  }

  if (!q.correctOptionId.trim()) {
    flags.push("Missing correct answer.");
  } else if (!cleanOptions.some((o) => o.id === q.correctOptionId)) {
    flags.push("Correct answer must match one of the choices.");
  }

  if (q.hasDiagram) {
    if (!q.diagramDescription || q.diagramDescription.trim().length < 8) {
      flags.push("Add a short diagram description.");
    } else if (!q.diagramVerified) {
      flags.push("Confirm diagram description.");
    }
  }

  if (q.confidence === "low") {
    flags.push("Low scan clarity — double check text.");
  }

  return flags;
}

function extractLeadingInteger(sourceNumber: string): number | null {
  const match = sourceNumber.trim().match(/^(?:Q(?:uestion)?\.?\s*)?(\d+)/i);
  if (!match) return null;
  const num = Number.parseInt(match[1], 10);
  return Number.isFinite(num) && num > 0 && num <= 500 ? num : null;
}

export function computeCoverageReport(params: {
  questions: Array<{
    sourceNumber: string;
    pageNumber?: number;
    hasDiagram?: boolean;
    diagramDescription?: string;
    diagramVerified?: boolean;
    confidence?: "high" | "medium" | "low";
  }>;
  expectedNumbers?: string[];
  expectedTotalHint?: number | null;
  pageSummaries?: PageCoverageSummary[];
}): CoverageReport {
  const numCounts = new Map<number, number>();
  const detectedNumbers: string[] = [];

  for (const q of params.questions) {
    const src = (q.sourceNumber || "").trim();
    if (src) detectedNumbers.push(src);
    const intVal = extractLeadingInteger(src);
    if (intVal !== null) {
      numCounts.set(intVal, (numCounts.get(intVal) || 0) + 1);
    }
  }

  const expectedIntSet = new Set<number>();
  if (params.expectedNumbers) {
    for (const raw of params.expectedNumbers) {
      const n = extractLeadingInteger(raw);
      if (n !== null) expectedIntSet.add(n);
    }
  }

  const presentInts = Array.from(numCounts.keys()).sort((a, b) => a - b);
  const maxPresent = presentInts.length > 0 ? presentInts[presentInts.length - 1] : 0;
  const maxExpectedFromList =
    expectedIntSet.size > 0 ? Math.max(...Array.from(expectedIntSet)) : 0;
  const expectedTotal =
    params.expectedTotalHint && params.expectedTotalHint > 0
      ? Math.floor(params.expectedTotalHint)
      : Math.max(maxExpectedFromList, maxPresent, params.questions.length) || null;

  const missingNumbers: number[] = [];
  const checkUpper =
    expectedTotal !== null
      ? Math.min(expectedTotal, 200)
      : Math.min(Math.max(maxExpectedFromList, maxPresent), 200);

  const checkLower =
    presentInts.length > 0 && presentInts[0] > 1 && presentInts[0] <= 3
      ? 1
      : presentInts.length > 0
        ? presentInts[0]
        : 1;

  for (let n = checkLower; n <= checkUpper; n++) {
    if (!numCounts.has(n)) {
      missingNumbers.push(n);
    }
  }

  for (const expNum of Array.from(expectedIntSet).sort((a, b) => a - b)) {
    if (!numCounts.has(expNum) && !missingNumbers.includes(expNum)) {
      missingNumbers.push(expNum);
    }
  }
  missingNumbers.sort((a, b) => a - b);

  const duplicateNumbers = Array.from(numCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([num]) => num)
    .sort((a, b) => a - b);

  const diagramCount = params.questions.filter((q) => Boolean(q.hasDiagram)).length;
  const unverifiedDiagramCount = params.questions.filter(
    (q) => Boolean(q.hasDiagram) && !q.diagramVerified,
  ).length;
  const lowConfidenceCount = params.questions.filter(
    (q) => q.confidence === "low",
  ).length;

  // Build page summaries if not supplied
  let pageSummaries = params.pageSummaries || [];
  if (pageSummaries.length === 0 && params.questions.length > 0) {
    const byPage = new Map<number, PageCoverageSummary>();
    for (const q of params.questions) {
      const pNum = q.pageNumber && q.pageNumber >= 1 ? q.pageNumber : 1;
      const cur = byPage.get(pNum) || {
        pageNumber: pNum,
        foundCount: 0,
        questionNumbers: [],
        hasDiagrams: false,
      };
      cur.foundCount += 1;
      if (q.sourceNumber) cur.questionNumbers.push(q.sourceNumber);
      if (q.hasDiagram) cur.hasDiagrams = true;
      byPage.set(pNum, cur);
    }
    pageSummaries = Array.from(byPage.values()).sort((a, b) => a.pageNumber - b.pageNumber);
  }

  const warnings: string[] = [];
  if (missingNumbers.length > 0) {
    const preview = missingNumbers.slice(0, 10).map((n) => `Q${n}`).join(", ");
    warnings.push(
      `Possible missing ${missingNumbers.length === 1 ? "question" : "questions"}: ${preview}${
        missingNumbers.length > 10 ? "…" : ""
      }.`,
    );
  }
  if (duplicateNumbers.length > 0) {
    warnings.push(
      `Duplicate question numbers found: ${duplicateNumbers.map((n) => `Q${n}`).join(", ")}.`,
    );
  }
  if (params.expectedTotalHint && params.questions.length < params.expectedTotalHint) {
    warnings.push(
      `Extracted ${params.questions.length} of ${params.expectedTotalHint} expected questions.`,
    );
  }
  if (unverifiedDiagramCount > 0) {
    warnings.push(
      `${unverifiedDiagramCount} diagram ${
        unverifiedDiagramCount === 1 ? "question needs" : "questions need"
      } diagram verification before publishing.`,
    );
  }
  if (lowConfidenceCount > 0) {
    warnings.push(
      `${lowConfidenceCount} ${
        lowConfidenceCount === 1 ? "question has" : "questions have"
      } low scan clarity — double check before publishing.`,
    );
  }

  return {
    extractedCount: params.questions.length,
    expectedTotal,
    detectedNumbers,
    missingNumbers,
    duplicateNumbers,
    diagramCount,
    unverifiedDiagramCount,
    lowConfidenceCount,
    pageSummaries,
    warnings,
  };
}

export async function inspectPdfTextByPage(
  buffer: Buffer,
): Promise<PdfInspectionResult> {
  const header = buffer.subarray(0, 5).toString("ascii");
  if (!header.startsWith("%PDF-")) {
    throw new Error(
      "That file does not look like a valid PDF. Upload a PDF, clear page photo, or paste the questions.",
    );
  }

  const uint8 = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const result = await extractText(uint8, { mergePages: false });
  const rawPages = Array.isArray(result.text)
    ? result.text
    : [String(result.text || "")];

  const pageTexts = rawPages.map((p) => normalizeExtractedText(String(p || "")));
  const totalPages = Math.max(1, pageTexts.length);
  const mergedText = pageTexts.join("\n\n").trim();
  const totalChars = pageTexts.reduce((sum, p) => sum + p.length, 0);
  const avgCharsPerPage = Math.round(totalChars / totalPages);
  const hasSparsePage = pageTexts.some((p) => p.length < 40);
  const isLikelyScanned = avgCharsPerPage < 80 || hasSparsePage;
  const mentionsDiagrams = detectDiagramMention(mergedText);

  return {
    totalPages,
    pageTexts,
    mergedText,
    totalChars,
    avgCharsPerPage,
    isLikelyScanned,
    mentionsDiagrams,
  };
}

export async function extractPlainTextFromPdfBuffer(
  buffer: Buffer,
): Promise<string> {
  const info = await inspectPdfTextByPage(buffer);
  return info.mergedText;
}

export function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitIntoQuestionBlocks(text: string): Array<{ raw: string; sourceNumber: string }> {
  const lines = text.split("\n");
  const blocks: Array<{ raw: string; sourceNumber: string }> = [];
  let current: string[] = [];
  let currentNum = "";

  const qStartPattern = /^(?:Q(?:uestion)?\s*\.?\s*(\d+)|(\d+)\s*[.)\]])\s+(?=\S)/i;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (current.length > 0 && current[current.length - 1] !== "") {
        current.push("");
      }
      continue;
    }

    const startMatch = line.match(qStartPattern);
    if (startMatch) {
      if (current.length > 0) {
        const joined = current.join("\n").trim();
        if (joined) blocks.push({ raw: joined, sourceNumber: currentNum });
      }
      currentNum = startMatch[1] || startMatch[2] || "";
      current = [line];
    } else {
      current.push(line);
    }
  }

  if (current.length > 0) {
    const joined = current.join("\n").trim();
    if (joined) blocks.push({ raw: joined, sourceNumber: currentNum });
  }

  return blocks.filter((b) => b.raw.length >= 8);
}

function parseSingleBlock(
  block: { raw: string; sourceNumber: string },
  index: number,
): ParsedDraftQuestion | null {
  const lines = block.raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  const promptLines: string[] = [];
  const options: ParsedDraftOption[] = [];
  let correctOptionId = "";
  const explanationLines: string[] = [];
  let section: "prompt" | "options" | "explanation" = "prompt";

  const stripQuestionPrefix = (line: string) =>
    line.replace(/^(?:Q(?:uestion)?\s*\.?\s*\d+\s*[.):-]?\s*|\d+\s*[.)\]]\s+)/i, "").trim();

  const optionLineRe = /^\(?([A-Da-d])[\).:\]]\s+(.+)$/;
  const inlineOptionsRe = /(?:^|\s)\(?([A-Da-d])[\).:\]]\s+/g;
  const answerLineRe = /^(?:Correct\s+Answer|Answer|Ans)\s*[:\-–=]\s*(.+)$/i;
  const explanationLineRe = /^(?:Explanation|Solution|Exp|Hint|Sol)\s*[:\-–]\s*(.*)$/i;

  const parseInlineOptions = (line: string): ParsedDraftOption[] => {
    const matches = Array.from(line.matchAll(inlineOptionsRe));
    if (matches.length < 2) return [];
    const parsed: ParsedDraftOption[] = [];
    for (let i = 0; i < matches.length; i++) {
      const letter = matches[i][1].toLowerCase();
      const start = (matches[i].index ?? 0) + matches[i][0].length;
      const end = i + 1 < matches.length ? (matches[i + 1].index ?? line.length) : line.length;
      const optText = line.slice(start, end).trim();
      if (optText) {
        parsed.push({ id: letter, text: optText });
      }
    }
    return parsed;
  };

  const resolveAnswerId = (rawAns: string, currentOpts: ParsedDraftOption[]): string => {
    const cleaned = rawAns.trim();
    const letterMatch = cleaned.match(/^\(?([A-Da-d])[\).:\]]?(?:\s|$)/);
    if (letterMatch) {
      return letterMatch[1].toLowerCase();
    }
    const lower = cleaned.toLowerCase();
    const exactMatch = currentOpts.find((o) => o.text.trim().toLowerCase() === lower);
    return exactMatch ? exactMatch.id : "";
  };

  for (let i = 0; i < lines.length; i++) {
    const line = i === 0 ? stripQuestionPrefix(lines[i]) : lines[i];
    if (!line) continue;

    const expMatch = line.match(explanationLineRe);
    if (expMatch) {
      section = "explanation";
      if (expMatch[1].trim()) explanationLines.push(expMatch[1].trim());
      continue;
    }

    const ansMatch = line.match(answerLineRe);
    if (ansMatch) {
      const ansPart = ansMatch[1].trim();
      const inlineExp = ansPart.match(
        /^(.+?)\s*(?:\||;)\s*(?:Explanation|Solution|Exp)\s*[:\-–]\s*(.+)$/i,
      );
      if (inlineExp) {
        correctOptionId = resolveAnswerId(inlineExp[1], options);
        explanationLines.push(inlineExp[2].trim());
        section = "explanation";
      } else {
        correctOptionId = resolveAnswerId(ansPart, options);
      }
      continue;
    }

    const inlineOpts = parseInlineOptions(line);
    if (inlineOpts.length >= 2) {
      section = "options";
      for (const opt of inlineOpts) {
        if (!options.some((o) => o.id === opt.id)) {
          options.push(opt);
        }
      }
      continue;
    }

    const singleOpt = line.match(optionLineRe);
    if (singleOpt) {
      section = "options";
      const letter = singleOpt[1].toLowerCase();
      let optText = singleOpt[2].trim();
      if (/\s*\*+$/.test(optText) || /\[correct\]$/i.test(optText)) {
        optText = optText.replace(/\s*\*+$/, "").replace(/\[correct\]$/i, "").trim();
        if (!correctOptionId) {
          correctOptionId = letter;
        }
      }
      if (!options.some((o) => o.id === letter)) {
        options.push({ id: letter, text: optText });
      }
      continue;
    }

    if (section === "prompt") {
      promptLines.push(line);
    } else if (section === "explanation") {
      explanationLines.push(line);
    } else if (section === "options" && options.length > 0) {
      options[options.length - 1].text = `${options[options.length - 1].text} ${line}`.trim();
    }
  }

  const prompt = promptLines.join(" ").trim();
  if (!prompt && options.length === 0) {
    return null;
  }

  const normalizedOptions = options.slice(0, 4).map((opt, idx) => ({
    id: ["a", "b", "c", "d"].includes(opt.id) ? opt.id : String.fromCharCode(97 + idx),
    text: opt.text.trim(),
  }));

  const hasDiagram = detectDiagramMention(prompt);
  const reviewFlags = validateDraftQuestion({
    prompt,
    options: normalizedOptions,
    correctOptionId,
    hasDiagram,
    diagramDescription: "",
    diagramVerified: false,
    confidence: hasDiagram ? "medium" : "high",
  });

  return {
    tempId: `draft_${index + 1}`,
    sourceNumber: block.sourceNumber || String(index + 1),
    pageNumber: 1,
    prompt,
    options: normalizedOptions,
    correctOptionId,
    explanation: explanationLines.join(" ").trim(),
    hasDiagram,
    diagramDescription: "",
    diagramVerified: false,
    confidence: hasDiagram ? "medium" : "high",
    notes: hasDiagram ? "Text mentions a diagram — use Visual scan or add a description." : "",
    reviewFlags,
  };
}

export function parseQuestionsFromText(
  rawText: string,
  expectedTotalHint?: number | null,
): QuestionParseResult {
  const normalized = normalizeExtractedText(rawText);
  const warnings: string[] = [];

  if (normalized.length < 20) {
    return {
      extractedChars: normalized.length,
      questions: [],
      warnings: [
        "Too little readable text was found. Use Visual scan for scanned PDFs or page photos.",
      ],
      coverage: computeCoverageReport({ questions: [], expectedTotalHint }),
    };
  }

  const blocks = splitIntoQuestionBlocks(normalized);
  const questions: ParsedDraftQuestion[] = [];

  blocks.forEach((block, idx) => {
    const parsed = parseSingleBlock(block, idx);
    if (parsed && (parsed.options.length > 0 || parsed.prompt.length >= 12)) {
      questions.push({
        ...parsed,
        tempId: `draft_${questions.length + 1}`,
      });
    }
  });

  if (questions.length > 100) {
    warnings.push("Only the first 100 questions were extracted from this upload.");
    questions.length = 100;
  }

  const coverage = computeCoverageReport({ questions, expectedTotalHint });
  warnings.push(...coverage.warnings);

  if (questions.length === 0) {
    warnings.unshift(
      "Could not detect numbered multiple-choice questions. Try Visual scan for scanned or diagram papers.",
    );
  }

  return {
    extractedChars: normalized.length,
    questions,
    warnings,
    coverage,
  };
}
