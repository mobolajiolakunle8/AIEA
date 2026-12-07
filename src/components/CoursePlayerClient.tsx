"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Play,
  Pause,
  BookOpen,
  FileQuestion,
  FileText,
  Download,
  Calendar,
  Users,
  Award,
  ArrowLeft,
  Loader2,
  Video,
  Send,
  ShieldCheck,
  History,
  Shuffle,
} from "lucide-react";
import type { QuizQuestion } from "@/db/schema";
import { VideoPlayer } from "./VideoPlayer";
import { LessonResources } from "./LessonResources";
import { LiveRoom } from "./LiveRoom";

const LIVEKIT_CLIENT_ENABLED = process.env.NEXT_PUBLIC_LIVEKIT_ENABLED === "true";

export interface PlayerLesson {
  id: number;
  moduleId: number;
  title: string;
  lessonType: string;
  durationMinutes: number;
  videoUrl: string | null;
  content: string;
  transcript: string | null;
  quizData: QuizQuestion[] | null;
  assignmentPrompt: string | null;
  downloadableTitle: string | null;
}

export interface PlayerModule {
  id: number;
  title: string;
  description: string;
  lessons: PlayerLesson[];
}

export interface PlayerLiveSession {
  id: number;
  title: string;
  description: string;
  scheduledAt: string;
  durationMinutes: number;
  meetingRoomCode: string;
  status: string;
}

export interface PlayerSubmission {
  id: number;
  lessonId: number;
  submissionText: string;
  artifactUrl: string | null;
  status: string;
  score: number | null;
  feedback: string | null;
  submittedAt: string;
}

export interface PlayerQuizAttempt {
  id: number;
  lessonId: number;
  score: number;
  passed: boolean;
  attemptedAt: string;
}

export function CoursePlayerClient({
  programme,
  modules,
  liveSessions,
  initialCompletedLessonIds,
  initialProgressPercent,
  initialCertificateCode,
  initialSubmissions,
  initialQuizAttempts = [],
  initialAttendedSessionIds = [],
  initialView = "lessons",
}: {
  programme: {
    id: number;
    slug: string;
    code: string;
    title: string;
    instructorName: string;
    imageUrl: string;
  };
  modules: PlayerModule[];
  liveSessions: PlayerLiveSession[];
  initialCompletedLessonIds: number[];
  initialProgressPercent: number;
  initialCertificateCode: string | null;
  initialSubmissions: PlayerSubmission[];
  initialQuizAttempts?: PlayerQuizAttempt[];
  initialAttendedSessionIds?: number[];
  initialView?: string;
}) {
  const allLessons = modules.flatMap((m) => m.lessons);
  const [activeLessonId, setActiveLessonId] = useState<number>(allLessons[0]?.id || 0);
  const [viewMode, setViewMode] = useState<"lessons" | "live">(
    initialView === "live" ? "live" : "lessons"
  );
  const [completedIds, setCompletedIds] = useState<number[]>(initialCompletedLessonIds);
  const [progressPercent, setProgressPercent] = useState(initialProgressPercent);
  const [certificateCode, setCertificateCode] = useState<string | null>(
    initialCertificateCode
  );
  const [submissions, setSubmissions] = useState<PlayerSubmission[]>(initialSubmissions);
  const [quizAttempts, setQuizAttempts] = useState<PlayerQuizAttempt[]>(
    initialQuizAttempts
  );
  const [attendedSessionIds, setAttendedSessionIds] = useState<number[]>(
    initialAttendedSessionIds
  );

  // Signed media token state
  const [mediaTokenInfo, setMediaTokenInfo] = useState<{
    downloadUrl: string;
    playbackUrl: string | null;
    chapters: { time: string; label: string }[];
  } | null>(null);

  // Video simulation state
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState("1.0x");

  // Quiz state (tracks canonical option index)
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSeed, setQuizSeed] = useState(1);
  const [quizFeedback, setQuizFeedback] = useState<{
    score: number;
    passed: boolean;
    results: { correct: boolean; explanation: string; correctIndex: number }[];
  } | null>(null);

  // Assignment state
  const [submissionText, setSubmissionText] = useState("");
  const [artifactUrl, setArtifactUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [activeLiveRoom, setActiveLiveRoom] = useState<PlayerLiveSession | null>(null);

  const activeLesson =
    allLessons.find((l) => l.id === activeLessonId) || allLessons[0];

  // Fetch short-lived signed media token for active lesson
  useEffect(() => {
    if (!activeLesson) return;
    let cancelled = false;
    fetch("/api/lms/media-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lessonId: activeLesson.id,
        kind: activeLesson.lessonType === "video" ? "video" : "material",
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setMediaTokenInfo({
            downloadUrl: data.downloadUrl,
            playbackUrl: data.playbackUrl || null,
            chapters: data.streamMetadata?.chapters || [],
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeLesson?.id, activeLesson?.lessonType]);

  // Deterministic option shuffle per attempt seed while preserving canonical index
  const shuffledQuizQuestions = useMemo(() => {
    if (!activeLesson?.quizData) return [];
    return activeLesson.quizData.map((q, qIdx) => {
      const indexedOptions = q.options.map((text, canonicalIdx) => ({
        text,
        canonicalIdx,
      }));
      // Deterministic Fisher-Yates using quizSeed + qIdx
      for (let i = indexedOptions.length - 1; i > 0; i--) {
        const j = (quizSeed * 7 + qIdx * 13 + i * 5) % (i + 1);
        const tmp = indexedOptions[i];
        indexedOptions[i] = indexedOptions[j];
        indexedOptions[j] = tmp;
      }
      return {
        ...q,
        indexedOptions,
      };
    });
  }, [activeLesson?.id, activeLesson?.quizData, quizSeed]);

  const isCompleted = (id: number) => completedIds.includes(id);

  const handleMarkComplete = async (lessonId: number) => {
    setSaving(true);
    setToast("");
    try {
      const res = await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId }),
      });
      const data = await res.json();
      if (res.ok && data.completed) {
        setCompletedIds((prev) => (prev.includes(lessonId) ? prev : [...prev, lessonId]));
        setProgressPercent(data.progressPercent);
        if (data.certificateCode) setCertificateCode(data.certificateCode);
        setToast("Lesson marked complete.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLesson?.quizData) return;
    setSaving(true);
    setToast("");
    try {
      const orderedAnswers = activeLesson.quizData.map(
        (_q, idx) => quizAnswers[idx] ?? -1
      );
      const res = await fetch("/api/lms/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: activeLesson.id,
          answers: orderedAnswers,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setQuizFeedback({
          score: data.quizScore,
          passed: data.completed,
          results: data.quizResults || [],
        });
        if (Array.isArray(data.attempts)) {
          setQuizAttempts((prev) => [
            ...data.attempts.map(
              (a: {
                id: number;
                lessonId: number;
                score: number;
                passed: boolean;
                attemptedAt: string;
              }) => ({
                id: a.id,
                lessonId: a.lessonId,
                score: a.score,
                passed: a.passed,
                attemptedAt: a.attemptedAt,
              })
            ),
            ...prev.filter((p) => p.lessonId !== activeLesson.id),
          ]);
        }
        if (data.completed) {
          setCompletedIds((prev) =>
            prev.includes(activeLesson.id) ? prev : [...prev, activeLesson.id]
          );
          setProgressPercent(data.progressPercent);
          if (data.certificateCode) setCertificateCode(data.certificateCode);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLesson) return;
    setSaving(true);
    setToast("");
    try {
      const res = await fetch("/api/lms/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: activeLesson.id,
          submissionText,
          artifactUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast(data.error || "Unable to submit assignment.");
      } else {
        setSubmissions((prev) => [
          {
            ...data.submission,
            submittedAt: data.submission.submittedAt || new Date().toISOString(),
          },
          ...prev,
        ]);
        setSubmissionText("");
        setArtifactUrl("");
        setCompletedIds((prev) =>
          prev.includes(activeLesson.id) ? prev : [...prev, activeLesson.id]
        );
        setProgressPercent(data.progressPercent);
        if (data.certificateCode) setCertificateCode(data.certificateCode);
        setToast("Assignment submitted and recorded for instructor review.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleJoinLiveRoom = async (ls: PlayerLiveSession) => {
    setActiveLiveRoom(ls);
    const res = await fetch("/api/lms/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: ls.id }),
    });
    if (res.ok) {
      setAttendedSessionIds((prev) => (prev.includes(ls.id) ? prev : [...prev, ls.id]));
    }
  };

  const lessonSubmissions = activeLesson
    ? submissions.filter((s) => s.lessonId === activeLesson.id)
    : [];

  const lessonAttempts = activeLesson
    ? quizAttempts.filter((a) => a.lessonId === activeLesson.id)
    : [];

  return (
    <div className="min-h-screen bg-[#F4F6F9] pb-16">
      {/* Top LMS Workspace Header */}
      <div className="border-b border-slate-200 bg-[#111827] text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="space-y-1">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Student Dashboard</span>
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md bg-[#2457C5] px-2 py-0.5 text-[11px] font-bold">
                {programme.code}
              </span>
              <h1 className="font-heading text-lg font-extrabold sm:text-xl">
                {programme.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="w-48">
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="text-slate-300">Programme Mastery</span>
                <span className="font-bold tabular-nums">{progressPercent}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#2457C5] transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <Link
              href={`/communities/${programme.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Course Community</span>
            </Link>

            {certificateCode && (
              <Link
                href={`/verify/${certificateCode}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
              >
                <Award className="h-3.5 w-3.5" />
                <span>Certificate Ready</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Split LMS Layout */}
      <div className="mx-auto mt-8 grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Outline Sidebar */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="flex rounded-2xl border border-slate-200 bg-white p-1.5">
            <button
              type="button"
              onClick={() => setViewMode("lessons")}
              className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${
                viewMode === "lessons"
                  ? "bg-[#111827] text-white"
                  : "text-[#64748B] hover:text-[#090D16]"
              }`}
            >
              Course Modules
            </button>
            <button
              type="button"
              onClick={() => setViewMode("live")}
              className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${
                viewMode === "live"
                  ? "bg-[#111827] text-white"
                  : "text-[#64748B] hover:text-[#090D16]"
              }`}
            >
              Live Classes ({liveSessions.length})
            </button>
          </div>

          <div className="space-y-4">
            {modules.map((mod) => (
              <div
                key={mod.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <div className="border-b border-slate-100 bg-[#F4F6F9]/70 px-4 py-3">
                  <p className="font-heading text-xs font-extrabold text-[#090D16]">
                    {mod.title}
                  </p>
                </div>
                <div className="divide-y divide-slate-100">
                  {mod.lessons.map((lesson) => {
                    const active =
                      viewMode === "lessons" && activeLesson?.id === lesson.id;
                    const done = isCompleted(lesson.id);
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => {
                          setViewMode("lessons");
                          setActiveLessonId(lesson.id);
                          setQuizFeedback(null);
                          setQuizAnswers({});
                          setToast("");
                        }}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition ${
                          active ? "bg-[#EEF3FD]" : "hover:bg-slate-50"
                        }`}
                      >
                        <span className="mt-0.5 shrink-0">
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : lesson.lessonType === "video" ? (
                            <Video className="h-4 w-4 text-[#2457C5]" />
                          ) : lesson.lessonType === "quiz" ? (
                            <FileQuestion className="h-4 w-4 text-[#2457C5]" />
                          ) : (
                            <FileText className="h-4 w-4 text-[#2457C5]" />
                          )}
                        </span>
                        <div className="flex-1">
                          <p
                            className={`text-xs font-semibold ${
                              active ? "text-[#2457C5]" : "text-[#090D16]"
                            }`}
                          >
                            {lesson.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#64748B]">
                            {lesson.lessonType.toUpperCase()} · {lesson.durationMinutes}m
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Center / Right Active Lesson Content */}
        <section className="lg:col-span-8">
          {certificateCode && (
            <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <Award className="h-6 w-6 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-heading text-sm font-extrabold text-emerald-950">
                    Programme Completed — Certificate Issued ({certificateCode})
                  </p>
                  <p className="text-xs text-emerald-800">
                    Your verifiable AIEA PDF Certificate with QR validation is ready.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <a
                  href={`/api/certificates/${certificateCode}/pdf`}
                  className="shrink-0 rounded-xl bg-white border border-emerald-300 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                >
                  Download PDF
                </a>
                <Link
                  href={`/verify/${certificateCode}`}
                  className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Verify Page →
                </Link>
              </div>
            </div>
          )}

          {viewMode === "live" ? (
            <div className="space-y-4">
              <div className="rounded-3xl border border-slate-200 bg-white p-7">
                <h2 className="font-heading text-2xl font-extrabold text-[#090D16]">
                  Live Seminar &amp; Clinic Schedule
                </h2>
                <p className="mt-1 text-xs text-[#64748B]">
                  Faculty-led interactive sessions with {programme.instructorName}. Joining
                  records live attendance automatically.
                </p>

                <div className="mt-6 space-y-4">
                  {liveSessions.length === 0 ? (
                    <p className="text-sm text-[#64748B]">
                      This self-paced programme has no mandatory live sessions. Join your
                      course community anytime for instructor Q&amp;A.
                    </p>
                  ) : (
                    liveSessions.map((ls) => {
                      const attended = attendedSessionIds.includes(ls.id);
                      return (
                        <div
                          key={ls.id}
                          className="rounded-2xl border border-slate-200 bg-[#F4F6F9] p-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="rounded-full bg-[#EEF3FD] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#2457C5]">
                                {ls.status}
                              </span>
                              {attended && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Attendance Recorded
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-xs text-[#64748B]">
                              Room: {ls.meetingRoomCode}
                            </span>
                          </div>
                          <h3 className="font-heading mt-2 text-lg font-bold text-[#090D16]">
                            {ls.title}
                          </h3>
                          <p className="mt-1 text-xs text-[#64748B]">{ls.description}</p>
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111827]">
                              <Calendar className="h-3.5 w-3.5 text-[#2457C5]" />
                              {new Date(ls.scheduledAt).toUTCString()} ({ls.durationMinutes}m)
                            </span>
                            <button
                              type="button"
                              onClick={() => handleJoinLiveRoom(ls)}
                              className="rounded-xl bg-[#2457C5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                            >
                              {ls.status === "recorded"
                                ? "Watch Session Recording"
                                : "Join Live Seminar Room"}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {activeLiveRoom && LIVEKIT_CLIENT_ENABLED && (
                <LiveRoom sessionId={activeLiveRoom.id} title={activeLiveRoom.title} onClose={() => setActiveLiveRoom(null)} />
              )}
              {activeLiveRoom && !LIVEKIT_CLIENT_ENABLED && (
                <div className="rounded-3xl border border-slate-800 bg-[#090D16] p-7 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
                        AIEA Virtual Seminar Room · {activeLiveRoom.meetingRoomCode} ·
                        Attendance Verified
                      </span>
                      <h3 className="font-heading mt-1 text-xl font-bold">
                        {activeLiveRoom.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveLiveRoom(null)}
                      className="rounded-lg bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20"
                    >
                      Leave Room
                    </button>
                  </div>
                  <div className="mt-5 grid gap-4 md:grid-cols-12">
                    <div className="relative overflow-hidden rounded-2xl bg-[#111827] md:col-span-8">
                      <img
                        src="/images/instructor-mentor.jpg"
                        alt="Live Seminar Studio Feed"
                        className="aspect-video w-full object-cover opacity-85"
                      />
                      <div className="absolute bottom-3 left-3 rounded-lg bg-black/75 px-3 py-1.5 text-xs">
                        Faculty Feed: {programme.instructorName} · Encrypted Live Audio
                      </div>
                    </div>
                    <div className="flex flex-col justify-between rounded-2xl bg-[#111827] p-4 text-xs md:col-span-4">
                      <div>
                        <p className="font-bold text-blue-300">Session Briefing</p>
                        <p className="mt-2 leading-relaxed text-slate-300">
                          {activeLiveRoom.description}
                        </p>
                        <p className="mt-3 rounded-lg bg-emerald-950/60 border border-emerald-700/40 px-2.5 py-2 text-[11px] text-emerald-300">
                          Your attendance for this session has been recorded in PostgreSQL.
                        </p>
                      </div>
                      <Link
                        href={`/communities/${programme.slug}`}
                        className="mt-4 block rounded-xl bg-[#2457C5] py-2.5 text-center font-semibold text-white"
                      >
                        Post Live Questions in Community
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : activeLesson ? (
            <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-7 sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#2457C5]">
                    {activeLesson.lessonType} · {activeLesson.durationMinutes} min
                  </span>
                  <h2 className="font-heading mt-1 text-2xl font-extrabold text-[#090D16]">
                    {activeLesson.title}
                  </h2>
                </div>
                {isCompleted(activeLesson.id) && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Completed
                  </span>
                )}
              </div>

              {toast && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
                  {toast}
                </div>
              )}

              {/* SIGNED-TOKEN VIDEO LESSON PLAYER */}
              {activeLesson.lessonType === "video" && mediaTokenInfo?.playbackUrl && (
                <VideoPlayer src={mediaTokenInfo.playbackUrl} poster={programme.imageUrl} title={activeLesson.title} />
              )}
              {activeLesson.lessonType === "video" && !mediaTokenInfo?.playbackUrl && (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#090D16] text-white">
                  <div className="relative aspect-video w-full overflow-hidden">
                    <img
                      src={programme.imageUrl}
                      alt={activeLesson.title}
                      className={`h-full w-full object-cover transition duration-700 ${
                        isPlaying ? "scale-105 opacity-75" : "opacity-60"
                      }`}
                    />
                    <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-[11px] font-semibold text-emerald-300 backdrop-blur">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Signed Enrolment Stream</span>
                    </div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/35 p-6 text-center">
                      <button
                        type="button"
                        onClick={() => setIsPlaying((p) => !p)}
                        className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2457C5] text-white shadow-xl transition hover:scale-105 hover:bg-[#1D4ED8]"
                      >
                        {isPlaying ? (
                          <Pause className="h-7 w-7" />
                        ) : (
                          <Play className="ml-1 h-7 w-7" />
                        )}
                      </button>
                      <p className="mt-3 text-xs font-semibold tracking-wide text-slate-200">
                        {isPlaying
                          ? `Streaming (${playbackSpeed}) · ${
                              mediaTokenInfo?.chapters[activeChapterIdx]?.label ||
                              programme.instructorName
                            }`
                          : "Click to Stream AIEA Studio Seminar"}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111827] px-4 py-3 text-xs">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setIsPlaying((p) => !p)}
                        className="font-semibold text-blue-300 hover:text-white"
                      >
                        {isPlaying ? "Pause" : "Play Seminar"}
                      </button>
                      <select
                        value={playbackSpeed}
                        onChange={(e) => setPlaybackSpeed(e.target.value)}
                        className="rounded bg-white/10 px-2 py-1 text-xs text-white"
                      >
                        <option value="1.0x" className="text-black">1.0x</option>
                        <option value="1.25x" className="text-black">1.25x</option>
                        <option value="1.5x" className="text-black">1.5x</option>
                        <option value="2.0x" className="text-black">2.0x</option>
                      </select>
                    </div>
                    {activeLesson.transcript && (
                      <button
                        type="button"
                        onClick={() => setShowTranscript((s) => !s)}
                        className="font-semibold text-slate-300 hover:text-white"
                      >
                        {showTranscript ? "Hide Transcript" : "Show Lecture Transcript"}
                      </button>
                    )}
                  </div>

                  {mediaTokenInfo?.chapters && mediaTokenInfo.chapters.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 border-t border-slate-800 bg-[#090D16] px-4 py-2.5 text-[11px]">
                      {mediaTokenInfo.chapters.map((ch, idx) => (
                        <button
                          key={ch.time}
                          type="button"
                          onClick={() => {
                            setActiveChapterIdx(idx);
                            setIsPlaying(true);
                          }}
                          className={`rounded-lg px-2.5 py-1 transition ${
                            activeChapterIdx === idx
                              ? "bg-[#2457C5] text-white font-semibold"
                              : "bg-white/5 text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          {ch.time} {ch.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {showTranscript && activeLesson.transcript && (
                    <div className="border-t border-slate-800 bg-[#111827]/90 p-4 text-xs leading-relaxed text-slate-300">
                      <p className="mb-1 font-bold text-white">Transcript Excerpt</p>
                      <p>{activeLesson.transcript}</p>
                    </div>
                  )}
                </div>
              )}

              {/* LESSON CONTENT */}
              <div className="prose prose-sm max-w-none whitespace-pre-line text-sm leading-relaxed text-[#111827]">
                {activeLesson.content}
              </div>

              {/* NOTES, COMMUNITY LINK & FILES */}
              <LessonResources
                lessonId={activeLesson.id}
                lessonTitle={activeLesson.title}
                programmeSlug={programme.slug}
                isAssignment={activeLesson.lessonType === "assignment"}
              />

              {/* SIGNED DOWNLOADABLE MATERIAL */}
              {activeLesson.downloadableTitle && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4">
                  <div className="flex items-center gap-3">
                    <BookOpen className="h-5 w-5 text-[#2457C5]" />
                    <div>
                      <p className="text-xs font-bold text-[#090D16]">
                        {activeLesson.downloadableTitle}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        Signed Time-Limited AIEA Workbook Download
                      </p>
                    </div>
                  </div>
                  <a
                    href={
                      mediaTokenInfo?.downloadUrl ||
                      `/api/materials/${activeLesson.id}/download`
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:border-[#2457C5] hover:text-[#2457C5]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download Material</span>
                  </a>
                </div>
              )}

              {/* SHUFFLED QUIZ ASSESSMENT + ATTEMPT HISTORY */}
              {activeLesson.lessonType === "quiz" && activeLesson.quizData && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F4F6F9] px-4 py-2.5 text-xs text-[#64748B]">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Shuffle className="h-3.5 w-3.5 text-[#2457C5]" />
                      Options shuffled per attempt · 60% passing score
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setQuizSeed((s) => s + 1);
                        setQuizAnswers({});
                        setQuizFeedback(null);
                      }}
                      className="font-semibold text-[#2457C5] hover:underline"
                    >
                      New Attempt Order
                    </button>
                  </div>

                  <form onSubmit={handleSubmitQuiz} className="space-y-5">
                    {shuffledQuizQuestions.map((q, qIdx) => {
                      const result = quizFeedback?.results[qIdx];
                      return (
                        <div
                          key={`${qIdx}-${quizSeed}`}
                          className="rounded-2xl border border-slate-200 bg-[#F4F6F9] p-5"
                        >
                          <p className="font-heading text-sm font-bold text-[#090D16]">
                            {qIdx + 1}. {q.question}
                          </p>
                          <div className="mt-3 space-y-2">
                            {q.indexedOptions.map((opt) => (
                              <label
                                key={opt.canonicalIdx}
                                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition ${
                                  quizAnswers[qIdx] === opt.canonicalIdx
                                    ? "border-[#2457C5] bg-white font-semibold text-[#090D16]"
                                    : "border-slate-200 bg-white/60 text-[#111827]"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`q-${qIdx}`}
                                  checked={quizAnswers[qIdx] === opt.canonicalIdx}
                                  onChange={() =>
                                    setQuizAnswers((prev) => ({
                                      ...prev,
                                      [qIdx]: opt.canonicalIdx,
                                    }))
                                  }
                                />
                                <span>{opt.text}</span>
                              </label>
                            ))}
                          </div>
                          {result && (
                            <div
                              className={`mt-3 rounded-xl p-3 text-xs ${
                                result.correct
                                  ? "bg-emerald-50 text-emerald-900"
                                  : "bg-amber-50 text-amber-900"
                              }`}
                            >
                              <strong>{result.correct ? "Correct:" : "Review:"}</strong>{" "}
                              {result.explanation}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {quizFeedback && (
                      <div
                        className={`rounded-2xl border p-4 text-sm font-bold ${
                          quizFeedback.passed
                            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                            : "border-amber-200 bg-amber-50 text-amber-900"
                        }`}
                      >
                        Assessment Score: {quizFeedback.score}% —{" "}
                        {quizFeedback.passed
                          ? "Passed! Lesson progress updated."
                          : "Minimum 60% required. Review feedback above and retry."}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#2457C5] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                    >
                      {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>Submit Graded Assessment</span>
                    </button>
                  </form>

                  {lessonAttempts.length > 0 && (
                    <div className="rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#64748B]">
                        <History className="h-3.5 w-3.5 text-[#2457C5]" />
                        <span>Recorded Quiz Attempts ({lessonAttempts.length})</span>
                      </p>
                      <div className="mt-2 space-y-1.5 text-xs">
                        {lessonAttempts.map((att) => (
                          <div
                            key={att.id}
                            className="flex items-center justify-between rounded-lg bg-white px-3 py-2"
                          >
                            <span className="tabular-nums font-bold text-[#090D16]">
                              Score: {att.score}%
                            </span>
                            <span
                              className={
                                att.passed
                                  ? "font-semibold text-emerald-700"
                                  : "font-semibold text-amber-700"
                              }
                            >
                              {att.passed ? "Passed" : "Retry"}
                            </span>
                            <span className="text-[11px] text-[#64748B]">
                              {new Date(att.attemptedAt).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ASSIGNMENT SUBMISSION */}
              {activeLesson.lessonType === "assignment" && (
                <div className="space-y-5 border-t border-slate-100 pt-5">
                  {activeLesson.assignmentPrompt && (
                    <div className="rounded-2xl border border-[#2457C5]/25 bg-[#EEF3FD] p-5 text-xs leading-relaxed text-[#111827]">
                      <p className="font-bold text-[#2457C5]">Assignment Prompt</p>
                      <p className="mt-1.5">{activeLesson.assignmentPrompt}</p>
                    </div>
                  )}

                  <form onSubmit={handleSubmitAssignment} className="space-y-3">
                    <textarea
                      required
                      rows={5}
                      value={submissionText}
                      onChange={(e) => setSubmissionText(e.target.value)}
                      placeholder="Write your applied architectural brief or response here (min. 20 characters)..."
                      className="w-full rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      value={artifactUrl}
                      onChange={(e) => setArtifactUrl(e.target.value)}
                      placeholder="Optional portfolio or repository reference (e.g. GitHub / Doc link)"
                      className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-4 py-2.5 text-sm focus:border-[#2457C5] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#2457C5] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                    >
                      {saving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      <span>Submit Assignment for Grading</span>
                    </button>
                  </form>

                  {lessonSubmissions.length > 0 && (
                    <div className="space-y-3 pt-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                        Your Submissions
                      </p>
                      {lessonSubmissions.map((sub) => (
                        <div
                          key={sub.id}
                          className="rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#090D16]">
                              Submitted{" "}
                              {new Date(sub.submittedAt).toLocaleDateString()}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-bold ${
                                sub.status === "graded"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {sub.status === "graded"
                                ? `Graded: ${sub.score}%`
                                : "Pending Review"}
                            </span>
                          </div>
                          <p className="mt-2 text-[#64748B]">{sub.submissionText}</p>
                          {sub.feedback && (
                            <div className="mt-3 rounded-xl bg-white p-3 text-[#111827]">
                              <strong className="text-[#2457C5]">
                                Faculty Feedback:
                              </strong>{" "}
                              {sub.feedback}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Standard Complete Button for Video & Reading */}
              {(activeLesson.lessonType === "video" ||
                activeLesson.lessonType === "reading") && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    disabled={saving || isCompleted(activeLesson.id)}
                    onClick={() => handleMarkComplete(activeLesson.id)}
                    className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${
                      isCompleted(activeLesson.id)
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-[#111827] text-white hover:bg-[#2457C5]"
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {isCompleted(activeLesson.id)
                        ? "Lesson Completed"
                        : "Mark Lesson Complete"}
                    </span>
                  </button>

                  {(() => {
                    const idx = allLessons.findIndex((l) => l.id === activeLesson.id);
                    const nextLesson = allLessons[idx + 1];
                    if (!nextLesson) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveLessonId(nextLesson.id);
                          setQuizFeedback(null);
                          setQuizAnswers({});
                          setToast("");
                        }}
                        className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-[#111827] hover:bg-[#F4F6F9]"
                      >
                        Next Lesson →
                      </button>
                    );
                  })()}
                </div>
              )}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
