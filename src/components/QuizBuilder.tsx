"use client";

import React, { useState } from "react";
import { Plus, Trash2, Upload, Download } from "lucide-react";
import type { QuizQuestion } from "@/db/schema";
import { parseQuizCsv, parseQuizJson, QUIZ_CSV_TEMPLATE } from "@/lib/quiz-import";

const MAX_OPTIONS = 6;

export function QuizBuilder({
  value,
  onChange,
}: {
  value: QuizQuestion[];
  onChange: (questions: QuizQuestion[]) => void;
}) {
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importNote, setImportNote] = useState("");

  const patchQuestion = (idx: number, patch: Partial<QuizQuestion>) =>
    onChange(value.map((q, i) => (i === idx ? { ...q, ...patch } : q)));

  const setOption = (qIdx: number, oIdx: number, text: string) =>
    onChange(
      value.map((q, i) =>
        i === qIdx ? { ...q, options: q.options.map((o, j) => (j === oIdx ? text : o)) } : q
      )
    );

  const addOption = (qIdx: number) =>
    onChange(
      value.map((q, i) =>
        i === qIdx && q.options.length < MAX_OPTIONS ? { ...q, options: [...q.options, ""] } : q
      )
    );

  const removeOption = (qIdx: number, oIdx: number) =>
    onChange(
      value.map((q, i) => {
        if (i !== qIdx || q.options.length <= 2) return q;
        const options = q.options.filter((_, j) => j !== oIdx);
        let correctIndex = q.correctIndex;
        if (oIdx === q.correctIndex) correctIndex = 0;
        else if (oIdx < q.correctIndex) correctIndex = q.correctIndex - 1;
        return { ...q, options, correctIndex };
      })
    );

  const addQuestion = () =>
    onChange([...value, { question: "", options: ["", "", "", ""], correctIndex: 0, explanation: "" }]);

  const removeQuestion = (idx: number) => onChange(value.filter((_, i) => i !== idx));

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = file.name.toLowerCase().endsWith(".json") ? parseQuizJson(text) : parseQuizCsv(text);
    setImportErrors(result.errors);
    if (result.questions.length > 0) {
      onChange([...value, ...result.questions]);
      setImportNote(`Imported ${result.questions.length} question(s).`);
    } else {
      setImportNote("");
    }
    e.target.value = "";
  };

  const downloadTemplate = () => {
    const blob = new Blob([QUIZ_CSV_TEMPLATE], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aiea-quiz-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const inputClass = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#2457C5] focus:outline-none";

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-[#090D16]">Quiz Questions ({value.length})</p>
          <p className="text-[10px] text-[#64748B]">Learners need 60% to pass. Options are shuffled per attempt.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={downloadTemplate} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#111827] hover:border-[#2457C5]">
            <Download className="h-3 w-3" />
            CSV template
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#111827] hover:border-[#2457C5]">
            <Upload className="h-3 w-3" />
            Import CSV / JSON
            <input type="file" accept=".csv,.json" className="hidden" onChange={handleImport} />
          </label>
          <button type="button" onClick={addQuestion} className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#2457C5]">
            <Plus className="h-3 w-3" />
            Add question
          </button>
        </div>
      </div>

      {importNote && <p className="text-[11px] font-semibold text-emerald-700">{importNote}</p>}
      {importErrors.length > 0 && (
        <ul className="space-y-1 rounded-lg bg-amber-50 p-3 text-[11px] text-amber-900">
          {importErrors.map((err) => (
            <li key={err}>• {err}</li>
          ))}
        </ul>
      )}

      {value.length === 0 && (
        <p className="rounded-lg bg-white p-4 text-center text-xs text-[#64748B]">No questions yet. Add one or import a file.</p>
      )}

      {value.map((q, qIdx) => (
        <div key={qIdx} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-start gap-2">
            <span className="mt-2 text-xs font-bold text-[#2457C5]">Q{qIdx + 1}</span>
            <textarea
              rows={2}
              value={q.question}
              onChange={(e) => patchQuestion(qIdx, { question: e.target.value })}
              placeholder="Question text"
              className={inputClass}
            />
            <button type="button" onClick={() => removeQuestion(qIdx)} className="mt-1 rounded-lg p-1.5 text-[#64748B] hover:bg-red-50 hover:text-red-600" title="Remove question">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-2 pl-7">
            {q.options.map((opt, oIdx) => (
              <div key={oIdx} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`correct-${qIdx}`}
                  checked={q.correctIndex === oIdx}
                  onChange={() => patchQuestion(qIdx, { correctIndex: oIdx })}
                  title="Mark as correct answer"
                />
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => setOption(qIdx, oIdx, e.target.value)}
                  placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                  className={inputClass}
                />
                {q.options.length > 2 && (
                  <button type="button" onClick={() => removeOption(qIdx, oIdx)} className="text-[10px] font-semibold text-[#64748B] hover:text-red-600">
                    Remove
                  </button>
                )}
              </div>
            ))}
            <div className="flex items-center justify-between">
              {q.options.length < MAX_OPTIONS ? (
                <button type="button" onClick={() => addOption(qIdx)} className="text-[11px] font-semibold text-[#2457C5] hover:underline">
                  + Add option
                </button>
              ) : (
                <span />
              )}
              <span className="text-[10px] text-[#64748B]">Select the radio button beside the correct answer.</span>
            </div>
            <input
              type="text"
              value={q.explanation}
              onChange={(e) => patchQuestion(qIdx, { explanation: e.target.value })}
              placeholder="Explanation shown after answering"
              className={inputClass}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
