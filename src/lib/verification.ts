import { createHash } from "crypto";
import { mkdtemp, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";

/**
 * ID-card verification pipeline.
 *
 * Provider chain:
 *   1. Gemini Vision (@google/genai) — used when GEMINI_API_KEY is configured.
 *   2. tesseract.js OCR fallback — portable, works without any API key.
 *
 * Strict departmental gate: the extracted matriculation number must match
 * ^SEN/\d{2}/\d{4}$ or the login is rejected outright.
 *
 * Privacy: the raw card photo is never persisted — only its SHA-256 digest
 * (stored so the same card image can be recognised later) is kept.
 */

export const MATRIC_REGEX = /^SEN\/\d{2}\/\d{4}$/;
export const JAMB_REGEX = /^\d{12}[A-Z]{2}$/;
export type VerificationMode = "standard" | "custom";

export type ExtractedId = {
  is_valid_futa_id: boolean;
  full_name: string;
  matric_number: string;
  department?: string;
  confidence: number;
};

export type VerificationResult = {
  provider: "gemini" | "ocr";
  accepted: boolean;
  reason?: string;
  fields?: {
    fullName: string;
    matricNumber: string;
    department?: string;
    confidence: number;
  };
  cardHash: string;
};

export function sha256Hex(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

const OCR_CONFUSIONS: Array<[RegExp, string]> = [
  [/O/g, "0"],
  [/o/g, "0"],
  [/I/g, "1"],
  [/l/g, "1"],
  [/\|/g, "1"],
];

/** Fix OCR confusion inside a digit run, e.g. "SEN/2O/74I7" -> "SEN/20/7417". */
function normalizeDigitRun(run: string): string {
  let out = run;
  for (const [re, replacement] of OCR_CONFUSIONS) out = out.replace(re, replacement);
  return out.replace(/[^0-9]/g, "");
}

/**
 * Normalize a matriculation string to canonical SEN/XX/XXXX form.
 * Tolerates separators like spaces, dashes, dots and pipes.
 */
export function normalizeMatric(raw: string): string | null {
  if (!raw) return null;
  const cleaned = raw.toUpperCase().replace(/\s+/g, "");
  const match = cleaned.match(/SEN[^\dA-Z]*([0-9OIl|]{2})[^\dA-Z]*([0-9OIl|]{4})/);
  if (!match) return null;
  const yy = normalizeDigitRun(match[1]);
  const nnnn = normalizeDigitRun(match[2]);
  if (yy.length !== 2 || nnnn.length !== 4) return null;
  const candidate = `SEN/${yy}/${nnnn}`;
  return MATRIC_REGEX.test(candidate) ? candidate : null;
}

/**
 * Normalize a 14-character Nigerian JAMB registration number
 * (12 digits: 4-digit year + 8 digits, followed by 2 uppercase letters, e.g. 202610012345AB).
 */
export function normalizeJamb(raw: string): string | null {
  if (!raw) return null;
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9|]/g, "");
  const match = cleaned.match(/([0-9OIl|]{12})([A-Z]{2})/);
  if (!match) return null;
  const digits = normalizeDigitRun(match[1]);
  const suffix = match[2];
  if (digits.length !== 12) return null;
  const candidate = `${digits}${suffix}`;
  return JAMB_REGEX.test(candidate) ? candidate : null;
}

const GEMINI_PROMPT = `You are verifying a student identity card for the Department of Software Engineering, Federal University of Technology, Akure (FUTA), Nigeria.

Look at the image and decide:
1. Is this a legible student ID card (from FUTA or any university)?
2. Extract the holder's full name, matriculation number and department.
3. The matriculation number format for Software Engineering students is SEN/XX/XXXX where XX is the two-digit admission year and XXXX is the four-digit serial (example: SEN/25/7497).

Return STRICT JSON with fields:
- is_valid_futa_id (boolean): true ONLY if the image is a legible student ID card
- full_name (string): card holder's full name, title case
- matric_number (string): exactly as printed, keep separators
- department (string): department or faculty text if visible, else empty
- confidence (number): 0 to 1
If the image is not a student ID card, set is_valid_futa_id to false and use empty strings.`;

const GEMINI_CUSTOM_PROMPT = `You are verifying a custom student identity document (such as a JAMB registration slip, JAMB admission letter, FUTA screening/clearance slip, or custom 100-level ID) for a new 100-level student in the Department of Software Engineering, Federal University of Technology, Akure (FUTA), Nigeria.

Look at the image and decide:
1. Is this a legible academic/admission/JAMB/student document showing the student's name and JAMB registration number?
2. Extract the student's full name, 14-character JAMB registration number, and department (if visible).
3. The Nigerian JAMB registration number format is 14 characters: 12 digits (4-digit exam year + 8 digits) followed by 2 uppercase letters (example: 202610012345AB).

Return STRICT JSON with fields:
- is_valid_futa_id (boolean): true ONLY if the image is a legible academic/JAMB/student document with a visible name and JAMB registration number
- full_name (string): student's full name, title case
- matric_number (string): the 14-character JAMB registration number, no spaces
- department (string): department or course text if visible, else empty
- confidence (number): 0 to 1
If the image is not a valid academic/JAMB/student document, set is_valid_futa_id to false and use empty strings.`;

async function verifyWithGemini(
  buffer: Buffer,
  mime: string,
  mode: VerificationMode
): Promise<ExtractedId | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  try {
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1beta" },
    });
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL ?? "gemini-3-flash-preview",
      contents: {
        role: "user",
        parts: [
          { inlineData: { mimeType: mime, data: buffer.toString("base64") } },
          { text: mode === "custom" ? GEMINI_CUSTOM_PROMPT : GEMINI_PROMPT },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            is_valid_futa_id: { type: "boolean" },
            full_name: { type: "string" },
            matric_number: { type: "string" },
            department: { type: "string" },
            confidence: { type: "number" },
          },
          required: ["is_valid_futa_id", "full_name", "matric_number", "confidence"],
        },
      },
    });
    const text = response.text ?? "";
    const parsed = JSON.parse(text) as ExtractedId;
    return parsed;
  } catch (error) {
    console.error("[verify] gemini failed:", error instanceof Error ? error.message : error);
    return null;
  }
}

function parseOcrText(text: string): ExtractedId | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const upper = text.toUpperCase();

  const matricRaw = lines
    .map((line) => line.match(/SEN[\s/\\|.,:-]*[0-9OIl|]{2}[\s/\\|.,:-]*[0-9OIl|]{4}/i)?.[0])
    .find(Boolean);
  const matricNumber = matricRaw ? normalizeMatric(matricRaw) : null;

  let fullName = "";
  const nameLineIdx = lines.findIndex((l) => /^NAMES?\b/i.test(l));
  if (nameLineIdx >= 0) {
    // "NAME: JOHN DOE" on one line, or "NAME:" with the value on the next
    const inline = lines[nameLineIdx]
      .replace(/^NAMES?\s*[:.\-]?\s*/i, "")
      .replace(/[^A-Za-z'\- ]/g, "")
      .trim();
    if (inline.split(/\s+/).filter(Boolean).length >= 2 && inline.length >= 6) {
      fullName = inline;
    } else {
      const next = lines
        .slice(nameLineIdx + 1)
        .map((l) => l.replace(/[^A-Za-z'\- ]/g, "").trim())
        .find(
          (l) =>
            l.split(/\s+/).length >= 2 &&
            l.length >= 6 &&
            !/MATRIC|DEPT|LEVEL|FUTA|UNIVERSITY|STUDENT|IDENTITY|VALID|REGISTRAR|FACULTY|^NO\b/i.test(l)
        );
      fullName = next ?? "";
    }
  } else {
    const candidate = lines
      .filter((l) => !/FUTA|UNIVERSITY|STUDENT|IDENTITY|MATRIC|DEPT|LEVEL|FACULTY|VALID|REGISTRAR|PHOTO/i.test(l))
      .map((l) => l.replace(/[^A-Za-z'\- ]/g, "").trim())
      .filter((l) => l.split(/\s+/).length >= 2 && l.length >= 6)
      .sort((a, b) => b.length - a.length)[0];
    fullName = candidate ?? "";
  }
  fullName = fullName
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .trim();

  const deptLine = lines.find((l) => /SOFTWARE|COMPUTER|DEPT|ENGINEER/i.test(l)) ?? "";
  const department = deptLine.replace(/^DEPT(S)?\s*[:.\-]?\s*/i, "").replace(/\b(AFTER|FACULTY).*$/i, "").trim() || undefined;

  const hasFutaMarker = /FUTA|FEDERAL UNIVERSITY OF TECHNOLOGY/.test(upper);
  const hasSeMarker = /SOFTWARE\s*ENG|SENG|SEN[/\\]/.test(upper);

  if (!matricNumber) return null;
  return {
    is_valid_futa_id: (hasFutaMarker || hasSeMarker) && Boolean(fullName),
    full_name: fullName,
    matric_number: matricNumber,
    department,
    confidence: hasFutaMarker && hasSeMarker ? 0.75 : 0.55,
  };
}

function parseCustomOcrText(text: string): ExtractedId | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const upper = text.toUpperCase();

  const jambRaw = lines
    .map((line) => line.match(/\b([0-9OIl|]{12}[A-Z]{2})\b/i)?.[1])
    .find(Boolean);
  const jambNumber = jambRaw ? normalizeJamb(jambRaw) : null;
  if (!jambNumber) return null;

  const candidate = lines
    .filter((l) => !/JAMB|UTME|ADMISSION|FUTA|UNIVERSITY|REGISTRATION|CANDIDATE|SLIP|RESULT|SCORE|COURSE|DEPT|FACULTY/i.test(l))
    .map((l) => l.replace(/[^A-Za-z'\- ]/g, "").trim())
    .filter((l) => l.split(/\s+/).length >= 2 && l.length >= 6)
    .sort((a, b) => b.length - a.length)[0];

  const fullName = (candidate ?? "")
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .trim();

  const hasMarker = /JAMB|UTME|FUTA|FEDERAL UNIVERSITY OF TECHNOLOGY|SOFTWARE/.test(upper);

  return {
    is_valid_futa_id: hasMarker && Boolean(fullName),
    full_name: fullName,
    matric_number: jambNumber,
    department: "Software Engineering",
    confidence: hasMarker ? 0.7 : 0.5,
  };
}

async function verifyWithOcr(buffer: Buffer, mode: VerificationMode): Promise<ExtractedId | null> {
  const dir = await mkdtemp(path.join(tmpdir(), "asens-ocr-"));
  const file = path.join(dir, "card.png");
  try {
    await writeFile(file, buffer);
    const { createWorker } = await import("tesseract.js");
    const worker = await createWorker("eng");
    try {
      const { data } = await worker.recognize(file);
      return mode === "custom"
        ? parseCustomOcrText(data.text ?? "")
        : parseOcrText(data.text ?? "");
    } finally {
      await worker.terminate();
    }
  } catch (error) {
    console.error("[verify] ocr failed:", error instanceof Error ? error.message : error);
    return null;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function verifyIdCard(
  buffer: Buffer,
  mime = "image/png",
  mode: VerificationMode = "standard"
): Promise<VerificationResult> {
  const cardHash = sha256Hex(buffer);

  const gemini = await verifyWithGemini(buffer, mime, mode);
  const ocr = gemini ? null : await verifyWithOcr(buffer, mode);
  const result = gemini ?? ocr;

  if (!result) {
    return {
      provider: gemini ? "gemini" : "ocr",
      accepted: false,
      reason: "We could not read the document. Retake the photo with better, even lighting and make sure the full document is in frame.",
      cardHash,
    };
  }

  const provider: "gemini" | "ocr" = gemini ? "gemini" : "ocr";

  if (!result.is_valid_futa_id) {
    return {
      provider,
      accepted: false,
      reason:
        mode === "custom"
          ? "That image does not look like a valid JAMB or FUTA 100-level document. Please upload a clear JAMB slip, admission letter, or custom 100L ID."
          : "That image does not look like a valid FUTA student ID card. Access is restricted to Software Engineering students, FUTA Chapter.",
      cardHash,
    };
  }

  const identifier =
    mode === "custom"
      ? normalizeJamb(result.matric_number)
      : normalizeMatric(result.matric_number);

  if (!identifier) {
    return {
      provider,
      accepted: false,
      reason:
        mode === "custom"
          ? `The JAMB registration number could not be validated. It must be 14 characters (12 digits + 2 letters, e.g. 202610012345AB). We read: "${(result.matric_number || "nothing").slice(0, 24)}".`
          : `The matriculation number could not be validated. It must match the format SEN/XX/XXXX (e.g. SEN/25/7497). We read: "${(result.matric_number || "nothing").slice(0, 24)}".`,
      cardHash,
    };
  }

  const fullName = (result.full_name || "").replace(/\s+/g, " ").trim();
  if (!fullName || fullName.length < 3) {
    return {
      provider,
      accepted: false,
      reason:
        mode === "custom"
          ? "We found the JAMB registration number but could not read the full name. Please retake the photo with your name clearly visible."
          : "We found the matric number but could not read the full name on the card. Please retake the photo with the name clearly visible.",
      cardHash,
    };
  }

  return {
    provider,
    accepted: true,
    fields: {
      fullName,
      matricNumber: identifier,
      department: result.department || "Software Engineering",
      confidence: Math.max(0, Math.min(1, result.confidence ?? 0.6)),
    },
    cardHash,
  };
}
