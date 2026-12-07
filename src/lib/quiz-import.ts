import type { QuizQuestion } from "@/db/schema";
import { parseCsv } from "./csv";

export interface QuizImportResult {
  questions: QuizQuestion[];
  errors: string[];
}

function buildQuestion(
  question: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  label: string,
  errors: string[]
): QuizQuestion | null {
  const cleanOptions = options.map((o) => String(o ?? "").trim());
  if (!question.trim()) {
    errors.push(`${label}: the question text is missing.`);
    return null;
  }
  if (cleanOptions.length < 2 || cleanOptions.some((o) => o.length === 0)) {
    errors.push(`${label}: provide at least two non-empty options.`);
    return null;
  }
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= cleanOptions.length) {
    errors.push(`${label}: the correct answer must match one of the options.`);
    return null;
  }
  return {
    question: question.trim(),
    options: cleanOptions,
    correctIndex,
    explanation: explanation.trim() || "Review the lesson material for this concept.",
  };
}

export function parseQuizJson(text: string): QuizImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { questions: [], errors: ["The file is not valid JSON."] };
  }

  let list: unknown[] | null = null;
  if (Array.isArray(data)) {
    list = data;
  } else if (data && typeof data === "object" && Array.isArray((data as { questions?: unknown }).questions)) {
    list = (data as { questions: unknown[] }).questions;
  }
  if (!list) {
    return {
      questions: [],
      errors: ['JSON must be an array of questions, or an object with a "questions" array.'],
    };
  }

  const questions: QuizQuestion[] = [];
  const errors: string[] = [];
  list.forEach((item, idx) => {
    const row = (item ?? {}) as {
      question?: unknown;
      options?: unknown;
      correctIndex?: unknown;
      explanation?: unknown;
    };
    const built = buildQuestion(
      String(row.question ?? ""),
      Array.isArray(row.options) ? row.options.map((o) => String(o)) : [],
      Number(row.correctIndex),
      String(row.explanation ?? ""),
      `Question ${idx + 1}`,
      errors
    );
    if (built) questions.push(built);
  });
  if (questions.length === 0 && errors.length === 0) {
    errors.push("No questions were found in the file.");
  }
  return { questions, errors };
}

/**
 * CSV layout:
 * question, option_1, option_2, option_3, option_4, correct (1-4 or A-D), explanation
 */
export function parseQuizCsv(text: string): QuizImportResult {
  const rows = parseCsv(text);
  const questions: QuizQuestion[] = [];
  const errors: string[] = [];
  const start = rows.length > 0 && rows[0][0]?.trim().toLowerCase() === "question" ? 1 : 0;

  for (let i = start; i < rows.length; i++) {
    const r = rows[i];
    const label = `Row ${i + 1}`;
    const options = r.slice(1, 5).map((v) => v.trim());
    while (options.length > 2 && options[options.length - 1] === "") options.pop();

    const correctRaw = (r[5] ?? "").trim();
    const correctIndex = /^[A-Ha-h]$/.test(correctRaw)
      ? correctRaw.toUpperCase().charCodeAt(0) - 65
      : Number(correctRaw) - 1;

    const built = buildQuestion(r[0] ?? "", options, correctIndex, r[6] ?? "", label, errors);
    if (built) questions.push(built);
  }
  if (questions.length === 0 && errors.length === 0) {
    errors.push("No questions were found in the CSV.");
  }
  return { questions, errors };
}

export const QUIZ_CSV_TEMPLATE =
  "question,option_1,option_2,option_3,option_4,correct,explanation\n" +
  '"What does RAG stand for?","Random Access Graph","Retrieval-Augmented Generation","Recursive Agent Gateway","Rapid API Grid",B,"RAG grounds generation in retrieved documents."\n';
