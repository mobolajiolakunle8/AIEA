"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Calendar,
  FileCheck2,
  Users,
  PlusCircle,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Trash2,
  Pencil,
  History,
} from "lucide-react";
import type { QuizQuestion } from "@/db/schema";
import { QuizBuilder } from "./QuizBuilder";
import { LessonResources } from "./LessonResources";

export interface InstructorLessonItem {
  id: number;
  title: string;
  lessonType: string;
  durationMinutes: number;
  content: string;
  sortOrder: number;
  quizData?: QuizQuestion[] | null;
  muxPlaybackId?: string | null;
}

export interface InstructorProgramme {
  id: number;
  slug: string;
  code: string;
  title: string;
  deliveryMode: string;
  modules: { id: number; title: string; lessons: InstructorLessonItem[] }[];
  lessonCount: number;
  enrolmentCount: number;
}

export interface InstructorSubmission {
  id: number;
  studentName: string;
  studentEmail: string;
  programmeId: number;
  programmeTitle: string;
  lessonTitle: string;
  submissionText: string;
  artifactUrl: string | null;
  status: string;
  score: number | null;
  feedback: string | null;
  submittedAt: string;
}

export interface InstructorLiveSession {
  id: number;
  programmeId: number;
  programmeTitle: string;
  title: string;
  scheduledAt: string;
  durationMinutes: number;
  meetingRoomCode: string;
  status: string;
  attendees?: { name: string; email: string; joinedAt: string }[];
}

export interface InstructorQuizLog {
  id: number;
  lessonTitle: string;
  programmeTitle: string;
  studentName: string;
  score: number;
  passed: boolean;
  attemptedAt: string;
}

type Tab = "grading" | "curriculum" | "live" | "quizzes" | "communities";

export function InstructorPortalClient({
  instructorName,
  instructorTitle,
  programmes: initialProgrammes,
  initialSubmissions,
  initialLiveSessions,
  quizLogs = [],
}: {
  instructorName: string;
  instructorTitle: string | null;
  programmes: InstructorProgramme[];
  initialSubmissions: InstructorSubmission[];
  initialLiveSessions: InstructorLiveSession[];
  quizLogs?: InstructorQuizLog[];
}) {
  const [tab, setTab] = useState<Tab>("grading");
  const [programmes, setProgrammes] = useState(initialProgrammes);
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [liveList, setLiveList] = useState(initialLiveSessions);

  // Grading
  const [gradeInputs, setGradeInputs] = useState<Record<number, { score: string; feedback: string }>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  // Curriculum editor
  const [lessonProgId, setLessonProgId] = useState<number>(initialProgrammes[0]?.id || 0);
  const [lessonModuleId, setLessonModuleId] = useState<number>(initialProgrammes[0]?.modules[0]?.id || 0);
  const [editingLessonId, setEditingLessonId] = useState<number | null>(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonType, setLessonType] = useState("reading");
  const [lessonDuration, setLessonDuration] = useState("25");
  const [lessonContent, setLessonContent] = useState("");
  const [muxId, setMuxId] = useState("");
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [creatingLesson, setCreatingLesson] = useState(false);
  const [lessonNotice, setLessonNotice] = useState("");

  // Live classes
  const [liveProgId, setLiveProgId] = useState<number>(initialProgrammes[0]?.id || 0);
  const [liveTitle, setLiveTitle] = useState("");
  const [liveDesc, setLiveDesc] = useState("");
  const [liveDate, setLiveDate] = useState("2026-06-25T17:00:00Z");
  const [liveDuration, setLiveDuration] = useState("60");
  const [creatingLive, setCreatingLive] = useState(false);
  const [liveNotice, setLiveNotice] = useState("");

  const selectedLessonProg = programmes.find((p) => p.id === lessonProgId);

  const resetLessonForm = () => {
    setEditingLessonId(null);
    setLessonTitle("");
    setLessonContent("");
    setMuxId("");
    setQuizQuestions([]);
  };

  const handleGrade = async (subId: number) => {
    const draft = gradeInputs[subId];
    const score = Number(draft?.score ?? 90);
    const feedback = (draft?.feedback ?? "").trim();
    if (!feedback) return;

    setSavingId(subId);
    try {
      const res = await fetch("/api/lms/assignments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: subId, score, feedback }),
      });
      if (res.ok) {
        setSubmissions((prev) => prev.map((s) => (s.id === subId ? { ...s, status: "graded", score, feedback } : s)));
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModuleTitle.trim()) return;
    const res = await fetch("/api/lms/lessons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "module", programmeId: lessonProgId, title: newModuleTitle }),
    });
    if (res.ok) {
      const data = await res.json();
      setProgrammes((prev) =>
        prev.map((p) =>
          p.id === lessonProgId ? { ...p, modules: [...p.modules, { ...data.module, lessons: [] }] } : p
        )
      );
      setLessonModuleId(data.module.id);
      setNewModuleTitle("");
      setLessonNotice("New curriculum module created.");
    }
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setLessonNotice("");
    if (lessonType === "quiz" && quizQuestions.length === 0) {
      setLessonNotice("Add at least one quiz question, or import a question bank.");
      return;
    }
    setCreatingLesson(true);
    try {
      const quizPayload = lessonType === "quiz" ? quizQuestions : undefined;
      const mediaPayload = lessonType === "video" ? muxId : undefined;

      if (editingLessonId) {
        const res = await fetch("/api/lms/lessons", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lessonId: editingLessonId,
            title: lessonTitle,
            durationMinutes: Number(lessonDuration) || 25,
            content: lessonContent,
            quizData: quizPayload,
            muxPlaybackId: mediaPayload,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setProgrammes((prev) =>
            prev.map((p) => ({
              ...p,
              modules: p.modules.map((m) => ({
                ...m,
                lessons: m.lessons.map((l) => (l.id === editingLessonId ? { ...l, ...data.lesson } : l)),
              })),
            }))
          );
          setLessonNotice("Lesson updated.");
          resetLessonForm();
        } else {
          setLessonNotice("The lesson could not be updated.");
        }
      } else {
        const res = await fetch("/api/lms/lessons", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "lesson",
            programmeId: lessonProgId,
            moduleId: lessonModuleId,
            title: lessonTitle,
            lessonType,
            durationMinutes: Number(lessonDuration) || 25,
            content: lessonContent,
            quizData: quizPayload,
            muxPlaybackId: mediaPayload,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setProgrammes((prev) =>
            prev.map((p) =>
              p.id === lessonProgId
                ? {
                    ...p,
                    lessonCount: p.lessonCount + 1,
                    modules: p.modules.map((m) =>
                      m.id === data.lesson.moduleId ? { ...m, lessons: [...m.lessons, data.lesson] } : m
                    ),
                  }
                : p
            )
          );
          setLessonNotice("New lesson published to the programme curriculum.");
          resetLessonForm();
        } else {
          setLessonNotice("The lesson could not be published.");
        }
      }
    } finally {
      setCreatingLesson(false);
    }
  };

  const handleDeleteLesson = async (lessonId: number) => {
    const res = await fetch(`/api/lms/lessons?lessonId=${lessonId}`, { method: "DELETE" });
    if (res.ok) {
      setProgrammes((prev) =>
        prev.map((p) => ({
          ...p,
          lessonCount: p.modules.some((m) => m.lessons.some((l) => l.id === lessonId)) ? p.lessonCount - 1 : p.lessonCount,
          modules: p.modules.map((m) => ({ ...m, lessons: m.lessons.filter((l) => l.id !== lessonId) })),
        }))
      );
      if (editingLessonId === lessonId) resetLessonForm();
      setLessonNotice("Lesson removed from the curriculum.");
    }
  };

  const startEditing = (l: InstructorLessonItem) => {
    setEditingLessonId(l.id);
    setLessonTitle(l.title);
    setLessonDuration(String(l.durationMinutes));
    setLessonContent(l.content);
    setLessonType(l.lessonType);
    setMuxId(l.muxPlaybackId || "");
    setQuizQuestions(l.quizData || []);
    setLessonNotice("");
  };

  const handleCreateLive = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingLive(true);
    setLiveNotice("");
    try {
      const res = await fetch("/api/lms/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "live_session",
          programmeId: liveProgId,
          title: liveTitle,
          description: liveDesc,
          scheduledAt: liveDate,
          durationMinutes: Number(liveDuration) || 60,
        }),
      });
      const data = await res.json();
      if (res.ok && data.liveSession) {
        const progTitle = programmes.find((p) => p.id === liveProgId)?.title || "Programme";
        setLiveList((prev) => [{ ...data.liveSession, programmeTitle: progTitle, attendees: [] }, ...prev]);
        setLiveTitle("");
        setLiveDesc("");
        setLiveNotice("Live seminar scheduled. Learners receive a reminder 24 hours before it starts.");
      }
    } finally {
      setCreatingLive(false);
    }
  };

  const inputClass = "w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-sm focus:border-[#2457C5] focus:outline-none";
  const labelClass = "mb-1 block text-xs font-semibold text-[#111827]";

  return (
    <div className="bg-[#F4F6F9] pb-20">
      <section className="border-b border-slate-200 bg-[#111827] py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-300">AIEA Faculty &amp; Instructor Portal</p>
          <h1 className="font-heading mt-1 text-3xl font-extrabold">{instructorName}</h1>
          <p className="mt-1 text-sm text-slate-300">
            {instructorTitle || "AIEA Teaching Faculty"} · Managing {programmes.length} Programmes
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {[
              { id: "grading", label: "Assignments & Feedback", icon: FileCheck2 },
              { id: "curriculum", label: "Curriculum Editor", icon: BookOpen },
              { id: "live", label: "Live Classes & Attendance", icon: Calendar },
              { id: "quizzes", label: "Quiz Attempts", icon: History },
              { id: "communities", label: "Cohort Communities", icon: Users },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id as Tab)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                    tab === t.id ? "bg-[#2457C5] text-white" : "bg-white/10 text-slate-200 hover:bg-white/20"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* GRADING */}
        {tab === "grading" && (
          <div className="space-y-4">
            <h2 className="font-heading text-xl font-extrabold text-[#090D16]">Student Assignment Submissions ({submissions.length})</h2>
            {submissions.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-[#64748B]">
                No assignment submissions yet across your assigned programmes.
              </div>
            ) : (
              submissions.map((sub) => (
                <div key={sub.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-[#2457C5]">
                        {sub.programmeTitle} · {sub.lessonTitle}
                      </span>
                      <h3 className="font-heading text-base font-bold text-[#090D16]">
                        {sub.studentName} ({sub.studentEmail})
                      </h3>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        sub.status === "graded" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {sub.status === "graded" ? `Graded: ${sub.score}%` : "Awaiting Faculty Review"}
                    </span>
                  </div>

                  <div className="mt-4 rounded-2xl bg-[#F4F6F9] p-4 text-xs leading-relaxed text-[#111827]">
                    {sub.submissionText}
                    {sub.artifactUrl && <p className="mt-2 font-mono text-[11px] text-[#2457C5]">Artifact: {sub.artifactUrl}</p>}
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">Score (0–100)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={gradeInputs[sub.id]?.score ?? (sub.score !== null ? String(sub.score) : "90")}
                        onChange={(e) =>
                          setGradeInputs((prev) => ({
                            ...prev,
                            [sub.id]: {
                              score: e.target.value,
                              feedback: prev[sub.id]?.feedback ?? sub.feedback ?? "",
                            },
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-7">
                      <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">Constructive Faculty Feedback</label>
                      <input
                        type="text"
                        placeholder="Provide actionable rubric feedback…"
                        value={gradeInputs[sub.id]?.feedback ?? sub.feedback ?? ""}
                        onChange={(e) =>
                          setGradeInputs((prev) => ({
                            ...prev,
                            [sub.id]: {
                              score: prev[sub.id]?.score ?? (sub.score !== null ? String(sub.score) : "90"),
                              feedback: e.target.value,
                            },
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div className="flex items-end sm:col-span-3">
                      <button
                        type="button"
                        disabled={savingId === sub.id}
                        onClick={() => handleGrade(sub.id)}
                        className="w-full rounded-xl bg-[#111827] py-2.5 text-xs font-semibold text-white hover:bg-[#2457C5]"
                      >
                        {savingId === sub.id ? "Saving…" : "Save Grade & Notify"}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* CURRICULUM EDITOR */}
        {tab === "curriculum" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <form onSubmit={handleSaveLesson} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-7">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2457C5]">
                    <PlusCircle className="h-4 w-4" />
                    <span>{editingLessonId ? "Edit Lesson" : "Add Lesson, Quiz or Material"}</span>
                  </div>
                  {editingLessonId && (
                    <button type="button" onClick={resetLessonForm} className="text-xs text-[#64748B] hover:text-[#090D16]">
                      Cancel edit
                    </button>
                  )}
                </div>

                {lessonNotice && (
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{lessonNotice}</span>
                  </div>
                )}

                {!editingLessonId && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Programme</label>
                      <select
                        value={lessonProgId}
                        onChange={(e) => {
                          const id = Number(e.target.value);
                          setLessonProgId(id);
                          setLessonModuleId(programmes.find((x) => x.id === id)?.modules[0]?.id || 0);
                        }}
                        className={inputClass}
                      >
                        {programmes.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.code} — {p.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Module</label>
                      <select value={lessonModuleId} onChange={(e) => setLessonModuleId(Number(e.target.value))} className={inputClass}>
                        {(selectedLessonProg?.modules || []).map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Lesson Title</label>
                    <input type="text" required value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} placeholder="e.g. 2.3 Prompt Evaluation & Regression Suites" className={inputClass} />
                  </div>
                  {!editingLessonId && (
                    <div>
                      <label className={labelClass}>Type</label>
                      <select value={lessonType} onChange={(e) => setLessonType(e.target.value)} className={inputClass}>
                        <option value="reading">Reading &amp; Guide</option>
                        <option value="video">Video Lecture</option>
                        <option value="assignment">Assignment</option>
                        <option value="quiz">Quiz Assessment</option>
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Duration (minutes)</label>
                  <input type="number" value={lessonDuration} onChange={(e) => setLessonDuration(e.target.value)} className="w-32 rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2 text-sm" />
                </div>

                <div>
                  <label className={labelClass}>{lessonType === "quiz" ? "Instructions for learners" : "Lesson Notes / Study Material"}</label>
                  <textarea
                    required
                    rows={5}
                    value={lessonContent}
                    onChange={(e) => setLessonContent(e.target.value)}
                    placeholder="Write structured markdown notes, exercises, or assessment criteria…"
                    className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] p-4 text-sm focus:border-[#2457C5] focus:outline-none"
                  />
                </div>

                {lessonType === "video" && (
                  <div>
                    <label className={labelClass}>Mux Playback ID (signed HLS streaming)</label>
                    <input type="text" value={muxId} onChange={(e) => setMuxId(e.target.value)} placeholder="Leave blank to use the studio fallback" className={inputClass} />
                    <p className="mt-1 text-[11px] text-[#64748B]">Requires a signed Mux playback policy. Learners receive a 15-minute playback link.</p>
                  </div>
                )}

                {lessonType === "quiz" && <QuizBuilder value={quizQuestions} onChange={setQuizQuestions} />}

                <button type="submit" disabled={creatingLesson} className="inline-flex items-center gap-2 rounded-xl bg-[#2457C5] px-5 py-3 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50">
                  {creatingLesson && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{editingLessonId ? "Save Lesson Changes" : "Publish to LMS"}</span>
                </button>
              </form>

              {editingLessonId && (
                <LessonResources lessonId={editingLessonId} lessonTitle={lessonTitle} programmeSlug={selectedLessonProg?.slug || ""} isAssignment={false} showNotes={false} />
              )}

              <form onSubmit={handleAddModule} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5">
                <input
                  type="text"
                  required
                  placeholder={`New module title for ${selectedLessonProg?.code || "programme"}…`}
                  value={newModuleTitle}
                  onChange={(e) => setNewModuleTitle(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2 text-xs"
                />
                <button type="submit" className="rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2457C5]">
                  + Add Module
                </button>
              </form>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-3xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-base font-extrabold text-[#090D16]">{selectedLessonProg?.code} Modules &amp; Lessons</h3>
                  {selectedLessonProg && (
                    <Link href={`/learn/${selectedLessonProg.slug}`} className="text-xs font-semibold text-[#2457C5] hover:underline">
                      Preview LMS →
                    </Link>
                  )}
                </div>

                <div className="mt-4 space-y-4">
                  {(selectedLessonProg?.modules || []).map((mod) => (
                    <div key={mod.id} className="rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4">
                      <p className="text-xs font-bold text-[#090D16]">{mod.title}</p>
                      <div className="mt-2 space-y-1.5">
                        {mod.lessons.map((l) => (
                          <div key={l.id} className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs">
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-[#111827]">{l.title}</p>
                              <p className="text-[10px] text-[#64748B]">
                                {l.lessonType} · {l.durationMinutes}m
                                {l.lessonType === "quiz" ? ` · ${(l.quizData || []).length} questions` : ""}
                              </p>
                            </div>
                            <div className="flex items-center gap-1">
                              <button type="button" title="Edit lesson" onClick={() => startEditing(l)} className="rounded p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#2457C5]">
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button type="button" title="Delete lesson" onClick={() => handleDeleteLesson(l.id)} className="rounded p-1.5 text-[#64748B] hover:bg-red-50 hover:text-red-600">
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* LIVE CLASSES & ATTENDANCE */}
        {tab === "live" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <form onSubmit={handleCreateLive} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-7 lg:col-span-5">
              <h2 className="font-heading text-lg font-extrabold text-[#090D16]">Schedule a Live Seminar</h2>
              {liveNotice && <div className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">{liveNotice}</div>}
              <div>
                <label className={labelClass}>Programme</label>
                <select value={liveProgId} onChange={(e) => setLiveProgId(Number(e.target.value))} className={inputClass}>
                  {programmes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Session Title</label>
                <input type="text" required value={liveTitle} onChange={(e) => setLiveTitle(e.target.value)} placeholder="e.g. Live Office Hours & Architecture Review" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>UTC Date &amp; Time (ISO)</label>
                <input type="text" required value={liveDate} onChange={(e) => setLiveDate(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Duration (minutes)</label>
                <input type="number" value={liveDuration} onChange={(e) => setLiveDuration(e.target.value)} className="w-32 rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2 text-sm" />
              </div>
              <div>
                <label className={labelClass}>Description</label>
                <textarea rows={3} value={liveDesc} onChange={(e) => setLiveDesc(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] p-3.5 text-sm" />
              </div>
              <button type="submit" disabled={creatingLive} className="w-full rounded-xl bg-[#2457C5] py-3 text-xs font-semibold text-white hover:bg-[#1D4ED8]">
                {creatingLive ? "Scheduling…" : "Publish Live Class"}
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              <h2 className="font-heading text-lg font-extrabold text-[#090D16]">Scheduled Sessions &amp; Attendance ({liveList.length})</h2>
              {liveList.map((ls) => (
                <div key={ls.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#2457C5]">{ls.programmeTitle}</span>
                    <span className="font-mono text-[#64748B]">{ls.meetingRoomCode}</span>
                  </div>
                  <h3 className="font-heading mt-1 text-base font-bold text-[#090D16]">{ls.title}</h3>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {new Date(ls.scheduledAt).toUTCString()} · {ls.durationMinutes} min · {ls.status.toUpperCase()}
                  </p>
                  <div className="mt-3 rounded-xl bg-[#F4F6F9] p-3 text-xs">
                    <p className="font-bold text-[#090D16]">Recorded attendees ({ls.attendees?.length || 0})</p>
                    {ls.attendees && ls.attendees.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {ls.attendees.map((a) => (
                          <span key={a.email} className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#111827]">
                            {a.name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 text-[11px] text-[#64748B]">Attendance is recorded automatically when learners open the room.</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* QUIZ ATTEMPTS */}
        {tab === "quizzes" && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="font-heading text-xl font-extrabold text-[#090D16]">Student Quiz Attempts ({quizLogs.length})</h2>
            {quizLogs.length === 0 ? (
              <p className="mt-4 text-sm text-[#64748B]">No quiz attempts logged yet across your programmes.</p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 text-xs">
                {quizLogs.map((log) => (
                  <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="font-bold text-[#090D16]">{log.studentName}</p>
                      <p className="text-[#64748B]">
                        {log.programmeTitle} · {log.lessonTitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold tabular-nums">{log.score}%</span>
                      <span className={`rounded-full px-2.5 py-0.5 font-bold ${log.passed ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                        {log.passed ? "Passed" : "Needs retry"}
                      </span>
                      <span className="text-[#64748B]">{new Date(log.attemptedAt).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* COMMUNITIES */}
        {tab === "communities" && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {programmes.map((p) => (
              <div key={p.id} className="rounded-3xl border border-slate-200 bg-white p-6">
                <span className="rounded-full bg-[#EEF3FD] px-2.5 py-0.5 text-[11px] font-bold text-[#2457C5]">Faculty Moderator</span>
                <h3 className="font-heading mt-3 text-lg font-bold text-[#090D16]">
                  {p.code}: {p.title}
                </h3>
                <p className="mt-2 text-xs text-[#64748B]">
                  Post pinned announcements, answer student questions, and share study guides directly with your cohort.
                </p>
                <Link href={`/communities/${p.slug}`} className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2457C5]">
                  <span>Open Cohort Community</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
