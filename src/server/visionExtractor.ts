import { GoogleGenAI } from "@google/genai";

export interface VisionExtractedOption {
  id: string;
  text: string;
}

export interface VisionExtractedQuestion {
  sourceNumber: string;
  pageNumber: number;
  prompt: string;
  options: VisionExtractedOption[];
  correctOptionId: string;
  explanation: string;
  hasDiagram: boolean;
  diagramDescription: string;
  confidence: "high" | "medium" | "low";
  notes: string;
}

export interface VisionPageSummary {
  pageNumber: number;
  foundCount: number;
  questionNumbers: string[];
  hasDiagrams: boolean;
}

export interface VisionExtractionResult {
  modelUsed: string;
  totalDetectedOnPaper: number;
  expectedNumbers: string[];
  pageSummaries: VisionPageSummary[];
  questions: VisionExtractedQuestion[];
}

export interface VisionUploadFile {
  buffer: Buffer;
  mimeType: string;
  filename: string;
}

const VISION_MODEL_ID = "gemini-helium";

let sharedVisionClient: GoogleGenAI | null = null;
let lastVisionKeyHash = "";

function getVisionClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  if (apiKey !== lastVisionKeyHash) {
    lastVisionKeyHash = apiKey;
    sharedVisionClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return sharedVisionClient;
}

export function isVisionExtractionAvailable(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    totalDetectedOnPaper: {
      type: "integer",
      description: "Total count of distinct numbered questions visible across the attached page(s).",
    },
    expectedNumbers: {
      type: "array",
      items: { type: "string" },
      description: "Every printed question number seen on the page(s) in reading order, e.g. ['1', '2', '3'].",
    },
    pageSummaries: {
      type: "array",
      items: {
        type: "object",
        properties: {
          pageNumber: { type: "integer" },
          foundCount: { type: "integer" },
          questionNumbers: { type: "array", items: { type: "string" } },
          hasDiagrams: { type: "boolean" },
        },
        required: ["pageNumber", "foundCount", "questionNumbers", "hasDiagrams"],
      },
    },
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          sourceNumber: {
            type: "string",
            description: "Exact printed question number, e.g. '1', '14', '3a'.",
          },
          pageNumber: {
            type: "integer",
            description: "1-based page number where this question appears.",
          },
          prompt: {
            type: "string",
            description: "Full question text in plain readable Unicode (no broken LaTeX). Preserve units, symbols, subscripts like H2O, powers like x^2, fractions like 3/4.",
          },
          options: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string", description: "Lowercase option key: 'a', 'b', 'c', or 'd'." },
                text: { type: "string" },
              },
              required: ["id", "text"],
            },
          },
          correctOptionId: {
            type: "string",
            description: "Lowercase 'a'|'b'|'c'|'d' ONLY if an answer key or marked answer is actually printed. Otherwise empty string ''.",
          },
          explanation: {
            type: "string",
            description: "Printed solution/explanation if present on the page, otherwise empty string ''.",
          },
          hasDiagram: {
            type: "boolean",
            description: "True if the question includes or depends on a diagram, circuit, graph, table, figure, chemical structure, or labeled image.",
          },
          diagramDescription: {
            type: "string",
            description: "If hasDiagram is true, write an accurate, complete text description of all visible labels, axes, values, arrows, bonds, angles, shapes, and connections. Otherwise ''.",
          },
          confidence: {
            type: "string",
            enum: ["high", "medium", "low"],
            description: "Scan clarity & extraction certainty. Use 'low' if text or diagram is blurry, cropped, or handwritten/hard to read.",
          },
          notes: {
            type: "string",
            description: "Short note if anything was partially cut off, unclear, or missing an option.",
          },
        },
        required: [
          "sourceNumber",
          "pageNumber",
          "prompt",
          "options",
          "correctOptionId",
          "explanation",
          "hasDiagram",
          "diagramDescription",
          "confidence",
          "notes",
        ],
      },
    },
  },
  required: ["totalDetectedOnPaper", "expectedNumbers", "pageSummaries", "questions"],
};

const SYSTEM_INSTRUCTION = `You are a careful exam-paper digitizer for Indian board and entrance exams (Madhyamik, HS Class 12, JEE, NEET, WBJEE).
Rules:
1. Read EVERY page top-to-bottom, left-to-right. Handle two-column exam papers accurately without merging columns.
2. NEVER skip a question, even if it has a circuit, graph, table, biology diagram, geometry figure, or chemical structure.
3. For every diagram/figure/table/structure, set hasDiagram=true and describe EVERY visible label, number, unit, arrow direction, axis scale, connection, angle, and bond clearly in diagramDescription.
4. Do NOT guess or invent answers! Only populate correctOptionId ('a'|'b'|'c'|'d') when the answer is explicitly marked or listed in an answer key on the attached pages. Otherwise set correctOptionId to "".
5. Record the exact printed question number in sourceNumber and the 1-based page index in pageNumber.
6. Populate totalDetectedOnPaper, expectedNumbers, and pageSummaries so the teacher can verify zero questions were missed.
7. If any text or label is blurry, cropped, or ambiguous, mark confidence="low" and mention what is unclear in notes.
8. Preserve Bengali or English text faithfully if the paper is bilingual or in Bengali.`;

function sanitizeVisionError(err: unknown): { status: number; message: string } {
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: number }).status)
      : typeof err === "object" && err !== null && "statusCode" in err
        ? Number((err as { statusCode?: number }).statusCode)
        : 500;
  const rawMsg = err instanceof Error ? err.message : String(err || "");
  const safeMsg = rawMsg
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED]")
    .replace(/Bearer\s+[0-9A-Za-z._-]+/gi, "Bearer [REDACTED]")
    .slice(0, 220);
  console.warn(`[visionExtractor] status=${status} msg=${safeMsg}`);

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawMsg)) {
    return {
      status: 429,
      message:
        "Visual scanning limit reached right now. Wait a minute and try again, or scan fewer pages at a time.",
    };
  }
  if (status === 403 || status === 401 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMsg)) {
    return {
      status: 503,
      message:
        "Visual scanning is not available with the current key. Check Settings > Secrets and try again.",
    };
  }
  if (/timeout|aborted/i.test(rawMsg)) {
    return {
      status: 504,
      message:
        "Scanning took too long for this file. Try uploading 2–4 pages at a time or clear page photos.",
    };
  }
  if (status === 503 || /unavailable|overloaded/i.test(rawMsg)) {
    return {
      status: 503,
      message:
        "Visual scanning is busy right now. Try again in a moment or upload fewer pages.",
    };
  }
  return {
    status: 502,
    message:
      "Could not finish visual scanning for this file. Try clearer page images or smaller batches of pages.",
  };
}

export class VisionExtractionError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = "VisionExtractionError";
    this.status = status;
  }
}

export async function extractQuestionsWithVision(params: {
  files: VisionUploadFile[];
  pageRangeHint?: string;
  expectedCountHint?: number;
  topicHint?: string;
}): Promise<VisionExtractionResult> {
  const ai = getVisionClient();
  if (!ai) {
    throw new VisionExtractionError(
      "Visual scanning is not configured on this server yet. Add the required key in Settings > Secrets.",
      503,
    );
  }

  const contentBlocks: Array<
    | { type: "document"; mime_type: string; data: string }
    | { type: "image"; mime_type: string; data: string }
    | { type: "text"; text: string }
  > = [];

  for (const file of params.files) {
    const base64Data = file.buffer.toString("base64");
    if (file.mimeType === "application/pdf") {
      contentBlocks.push({
        type: "document",
        mime_type: "application/pdf",
        data: base64Data,
      });
    } else {
      contentBlocks.push({
        type: "image",
        mime_type: file.mimeType,
        data: base64Data,
      });
    }
  }

  const promptParts = [
    "Extract EVERY multiple-choice question from the attached exam paper page(s) in strict JSON matching the schema.",
    "Include diagram descriptions whenever a question refers to or shows a figure, graph, circuit, table, or structure.",
  ];
  if (params.topicHint?.trim()) {
    promptParts.push(`Subject/topic context: ${params.topicHint.trim()}.`);
  }
  if (params.pageRangeHint?.trim()) {
    promptParts.push(`Focus specifically on these pages: ${params.pageRangeHint.trim()}.`);
  }
  if (params.expectedCountHint && params.expectedCountHint > 0) {
    promptParts.push(
      `The teacher expects around ${params.expectedCountHint} questions — double-check carefully so none are missed.`,
    );
  }

  contentBlocks.push({
    type: "text",
    text: promptParts.join(" "),
  });

  try {
    const interaction = await ai.interactions.create(
      {
        model: VISION_MODEL_ID,
        input: contentBlocks,
        system_instruction: SYSTEM_INSTRUCTION,
        store: false,
        generation_config: {
          thinking_level: "low",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: EXTRACTION_SCHEMA,
        },
      },
      { timeout: 60_000, maxRetries: 0 },
    );

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      throw new VisionExtractionError(
        "No readable questions were returned from the scan. Try clearer page photos or fewer pages.",
        422,
      );
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawJson) as Record<string, unknown>;
    } catch {
      throw new VisionExtractionError(
        "The scan output was incomplete (file may have too many pages). Try uploading 2–4 pages at a time.",
        422,
      );
    }

    const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
    const questions: VisionExtractedQuestion[] = rawQuestions
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((item, idx) => {
        const rawOpts = Array.isArray(item.options) ? item.options : [];
        const options: VisionExtractedOption[] = rawOpts
          .slice(0, 4)
          .filter((o): o is Record<string, unknown> => Boolean(o && typeof o === "object"))
          .map((o, oIdx) => {
            const rawId = typeof o.id === "string" ? o.id.trim().toLowerCase() : "";
            const id = ["a", "b", "c", "d"].includes(rawId)
              ? rawId
              : String.fromCharCode(97 + oIdx);
            return {
              id,
              text: typeof o.text === "string" ? o.text.trim() : "",
            };
          });

        const rawAns =
          typeof item.correctOptionId === "string"
            ? item.correctOptionId.trim().toLowerCase()
            : "";
        const correctOptionId = ["a", "b", "c", "d"].includes(rawAns) ? rawAns : "";
        const rawConf = typeof item.confidence === "string" ? item.confidence : "medium";
        const confidence: "high" | "medium" | "low" =
          rawConf === "high" || rawConf === "low" ? rawConf : "medium";

        return {
          sourceNumber:
            typeof item.sourceNumber === "string" && item.sourceNumber.trim()
              ? item.sourceNumber.trim()
              : String(idx + 1),
          pageNumber:
            typeof item.pageNumber === "number" && item.pageNumber >= 1
              ? Math.floor(item.pageNumber)
              : 1,
          prompt: typeof item.prompt === "string" ? item.prompt.trim() : "",
          options,
          correctOptionId,
          explanation: typeof item.explanation === "string" ? item.explanation.trim() : "",
          hasDiagram: Boolean(item.hasDiagram),
          diagramDescription:
            typeof item.diagramDescription === "string"
              ? item.diagramDescription.trim()
              : "",
          confidence,
          notes: typeof item.notes === "string" ? item.notes.trim() : "",
        };
      });

    const rawPageSummaries = Array.isArray(parsed.pageSummaries)
      ? parsed.pageSummaries
      : [];
    const pageSummaries: VisionPageSummary[] = rawPageSummaries
      .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === "object"))
      .map((p, idx) => ({
        pageNumber:
          typeof p.pageNumber === "number" && p.pageNumber >= 1
            ? Math.floor(p.pageNumber)
            : idx + 1,
        foundCount:
          typeof p.foundCount === "number" && p.foundCount >= 0
            ? Math.floor(p.foundCount)
            : 0,
        questionNumbers: Array.isArray(p.questionNumbers)
          ? p.questionNumbers.map((n) => String(n).trim()).filter(Boolean)
          : [],
        hasDiagrams: Boolean(p.hasDiagrams),
      }));

    const expectedNumbers = Array.isArray(parsed.expectedNumbers)
      ? parsed.expectedNumbers.map((n) => String(n).trim()).filter(Boolean)
      : questions.map((q) => q.sourceNumber);

    const totalDetectedOnPaper =
      typeof parsed.totalDetectedOnPaper === "number" && parsed.totalDetectedOnPaper >= 0
        ? Math.floor(parsed.totalDetectedOnPaper)
        : Math.max(expectedNumbers.length, questions.length);

    return {
      modelUsed: VISION_MODEL_ID,
      totalDetectedOnPaper,
      expectedNumbers,
      pageSummaries,
      questions,
    };
  } catch (err) {
    if (err instanceof VisionExtractionError) {
      throw err;
    }
    const sanitized = sanitizeVisionError(err);
    throw new VisionExtractionError(sanitized.message, sanitized.status);
  }
}
