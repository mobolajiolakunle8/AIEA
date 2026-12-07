"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquare, NotebookPen, Paperclip, Trash2, Upload, Download, Loader2 } from "lucide-react";

interface FileItem {
  id: number;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  kind: string;
  createdAt: string;
}

export function LessonResources({
  lessonId,
  lessonTitle,
  programmeSlug,
  isAssignment,
  showNotes = true,
}: {
  lessonId: number;
  lessonTitle: string;
  programmeSlug: string;
  isAssignment: boolean;
  showNotes?: boolean;
}) {
  // Private notes
  const [note, setNote] = useState("");
  const [savedNote, setSavedNote] = useState("");
  const [noteStatus, setNoteStatus] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  // Files
  const [files, setFiles] = useState<FileItem[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileMessage, setFileMessage] = useState("");
  const [compression, setCompression] = useState<{
    originalSize: string;
    finalSize: string;
    saved: string;
    savedPercent: number;
    method: string;
    note?: string;
  } | null>(null);

  useEffect(() => {
    if (!showNotes) return;
    fetch(`/api/lms/notes?lessonId=${lessonId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setNote(data.body || "");
          setSavedNote(data.body || "");
        }
      })
      .catch(() => {});
  }, [lessonId, showNotes]);

  const loadFiles = useCallback(async () => {
    const res = await fetch(`/api/files?lessonId=${lessonId}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setFiles(data.files || []);
      setCanManage(Boolean(data.canManage));
    }
  }, [lessonId]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const saveNote = async () => {
    setSavingNote(true);
    setNoteStatus("");
    try {
      const res = await fetch("/api/lms/notes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, body: note }),
      });
      if (res.ok) {
        setSavedNote(note);
        setNoteStatus("Saved privately");
      } else {
        setNoteStatus("Could not save your note");
      }
    } finally {
      setSavingNote(false);
    }
  };

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFileMessage("");
    setCompression(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("lessonId", String(lessonId));
      form.append("kind", isAssignment && !canManage ? "submission" : "material");
      const res = await fetch("/api/files", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setFileMessage(data.error || "Upload failed.");
      } else {
        setFileMessage(`Uploaded ${data.file.fileName}`);
        if (data.compression) setCompression(data.compression);
        await loadFiles();
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const remove = async (id: number) => {
    const res = await fetch(`/api/files/${id}`, { method: "DELETE" });
    if (res.ok) await loadFiles();
  };

  const formatSize = (bytes: number) =>
    bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {showNotes && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[#090D16]">
              <NotebookPen className="h-4 w-4 text-[#2457C5]" />
              <span>My Notes</span>
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Only visible to you</span>
          </div>
          <textarea
            rows={5}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={`Key takeaways from "${lessonTitle}"…`}
            className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] p-3 text-xs focus:border-[#2457C5] focus:bg-white focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={saveNote}
              disabled={savingNote || note === savedNote}
              className="rounded-xl bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2457C5] disabled:opacity-40"
            >
              {savingNote ? "Saving…" : "Save note"}
            </button>
            <span className="text-[11px] text-[#64748B]">{noteStatus}</span>
          </div>
          <Link
            href={`/communities/${programmeSlug}?ask=${encodeURIComponent(lessonTitle)}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2457C5] hover:underline"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Ask about this lesson in the community
          </Link>
        </div>
      )}

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-[#090D16]">
          <Paperclip className="h-4 w-4 text-[#2457C5]" />
          <span>{canManage ? "Lesson Files" : isAssignment ? "Submission Files" : "Downloads"}</span>
        </div>

        {files.length === 0 ? (
          <p className="text-xs text-[#64748B]">No files attached yet.</p>
        ) : (
          <ul className="space-y-2">
            {files.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#F4F6F9] px-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#111827]">{f.fileName}</p>
                  <p className="text-[10px] text-[#64748B]">
                    {f.kind === "submission" ? "Submission" : "Material"} · {formatSize(f.sizeBytes)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <a
                    href={`/api/files/${f.id}`}
                    className="rounded-lg p-1.5 text-[#2457C5] hover:bg-white"
                    title="Download"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => remove(f.id)}
                      className="rounded-lg p-1.5 text-[#64748B] hover:bg-white hover:text-red-600"
                      title="Remove"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-3.5 py-2.5 text-xs font-semibold text-[#111827] hover:border-[#2457C5] hover:text-[#2457C5]">
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          <span>{uploading ? "Uploading…" : canManage ? "Upload material" : isAssignment ? "Upload submission" : "Upload"}</span>
          <input type="file" className="hidden" disabled={uploading} onChange={upload} accept=".pdf,.txt,.md,.csv,.json,.py,.ipynb,.zip,.png,.jpg,.jpeg" />
        </label>
        {fileMessage && <p className="text-[11px] text-[#64748B]">{fileMessage}</p>}
        {compression && (
          <p className="rounded-lg bg-emerald-50 px-2.5 py-2 text-[10px] leading-relaxed text-emerald-800">
            <strong>Auto-compressed:</strong> {compression.originalSize} → {compression.finalSize}
            {compression.savedPercent > 0 ? ` (saved ${compression.saved}, ${compression.savedPercent}% smaller)` : ""}
            {compression.method !== "none" ? ` · ${compression.method}` : ""}
            {compression.note ? ` · ${compression.note}` : ""}
          </p>
        )}
        <p className="text-[10px] text-[#64748B]">
          Documents, images and video are compressed automatically on upload.
        </p>
      </div>
    </div>
  );
}
