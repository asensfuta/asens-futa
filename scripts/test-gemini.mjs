import { GoogleGenAI } from "@google/genai";
import { readFileSync } from "fs";

// Pull GEMINI_API_KEY from the gitignored .env
let apiKey = process.env.GEMINI_API_KEY;
for (const line of readFileSync("/home/z/my-project/.env", "utf8").split("\n")) {
  const m = line.match(/^\s*GEMINI_API_KEY\s*=\s*"?([^"\r\n]*)"?\s*$/);
  if (m && m[1]) apiKey = m[1];
}
if (!apiKey) {
  console.error("no GEMINI_API_KEY");
  process.exit(1);
}

const model = process.env.GEMINI_MODEL ?? "gemini-3-flash-preview";
const b64 = readFileSync("/tmp/test-id.png").toString("base64");

const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } });
const response = await ai.models.generateContent({
  model,
  contents: {
    role: "user",
    parts: [
      { inlineData: { mimeType: "image/png", data: b64 } },
      {
        text: `Look at the image and decide:
1. Is this a legible student ID card (from FUTA or any university)?
2. Extract the holder's full name, matriculation number and department.
Return STRICT JSON with fields is_valid_futa_id (boolean), full_name (string), matric_number (string), department (string), confidence (number 0-1). If not a student ID card, set is_valid_futa_id to false and use empty strings.`,
      },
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

console.log("model:", model);
console.log(response.text);
