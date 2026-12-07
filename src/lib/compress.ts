import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { spawn } from "child_process";

export interface CompressionResult {
  buffer: Buffer;
  fileName: string;
  contentType: string;
  originalBytes: number;
  finalBytes: number;
  method: string;
  note?: string;
}

const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp", "image/tiff"]);

const MAX_IMAGE_DIMENSION = 2000;
const IMAGE_QUALITY = 84;

export function byteSizeKb(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Only replace the original when compression meaningfully helps. */
const MIN_GAIN = 0.9; // keep the result only if it is at most 90% of the original

async function isFfmpegAvailable(): Promise<boolean> {
  return new Promise((resolve) => {
    const probe = spawn("ffmpeg", ["-version"], { stdio: "ignore" });
    probe.on("error", () => resolve(false));
    probe.on("close", (code) => resolve(code === 0));
  });
}

function runFfmpeg(args: string[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", args, { stdio: ["ignore", "pipe", "ignore"] });
    const chunks: Buffer[] = [];
    child.stdout.on("data", (c: Buffer) => chunks.push(c));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(Buffer.concat(chunks));
      else reject(new Error(`ffmpeg exited with code ${code}`));
    });
  });
}

/** Images: cap the longest edge and re-encode at high quality in the original format. */
async function compressImage(buffer: Buffer, contentType: string): Promise<{ buffer: Buffer; contentType: string; note: string }> {
  const pipeline = sharp(buffer, { failOn: "none" });
  const meta = await pipeline.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const longest = Math.max(width, height);

  const resizeIfNeeded = (input: Buffer) => {
    const base = sharp(input, { failOn: "none" });
    if (longest > MAX_IMAGE_DIMENSION) {
      return base.resize({
        width: width >= height ? MAX_IMAGE_DIMENSION : undefined,
        height: height > width ? MAX_IMAGE_DIMENSION : undefined,
        fit: "inside",
        withoutEnlargement: true,
      });
    }
    return base;
  };

  if (contentType.includes("jpeg") || contentType.includes("jpg")) {
    const out = await resizeIfNeeded(buffer).jpeg({ quality: IMAGE_QUALITY, mozjpeg: true }).toBuffer();
    return { buffer: out, contentType, note: "JPEG re-encoded" };
  }
  if (contentType.includes("webp")) {
    const out = await resizeIfNeeded(buffer).webp({ quality: IMAGE_QUALITY }).toBuffer();
    return { buffer: out, contentType, note: "WebP re-encoded" };
  }
  // PNG and TIFF: palette reduction keeps diagrams and screenshots visually identical while far smaller.
  const png = await resizeIfNeeded(buffer).png({ compressionLevel: 9, palette: true, quality: 92 }).toBuffer();
  return { buffer: png, contentType: "image/png", note: "PNG optimised" };
}

/** PDFs: rebuild the object graph with cross-reference and object streams. */
async function compressPdf(buffer: Buffer): Promise<{ buffer: Buffer; note: string }> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true, updateMetadata: false });
  const bytes = await doc.save({ useObjectStreams: true, addDefaultPage: false });
  return { buffer: Buffer.from(bytes), note: "PDF object streams applied" };
}

/**
 * Compresses an uploaded file to the smallest sensible size without visible quality loss.
 * Images are capped and re-encoded, PDFs are restructured, videos are transcoded when
 * ffmpeg is installed. Anything else is passed through unchanged.
 */
export async function compressFile(
  buffer: Buffer,
  fileName: string,
  contentType: string
): Promise<CompressionResult> {
  const originalBytes = buffer.length;
  const extension = (fileName.split(".").pop() || "").toLowerCase();

  try {
    if (IMAGE_TYPES.has(contentType)) {
      const { buffer: out, contentType: outType, note } = await compressImage(buffer, contentType);
      if (out.length <= originalBytes * MIN_GAIN) {
        return { buffer: out, fileName, contentType: outType, originalBytes, finalBytes: out.length, method: "sharp", note };
      }
      return { buffer, fileName, contentType, originalBytes, finalBytes: originalBytes, method: "none", note: "Already optimal" };
    }

    if (contentType === "application/pdf" || extension === "pdf") {
      const { buffer: out, note } = await compressPdf(buffer);
      if (out.length <= originalBytes * MIN_GAIN) {
        return { buffer: out, fileName, contentType: "application/pdf", originalBytes, finalBytes: out.length, method: "pdf-lib", note };
      }
      return { buffer, fileName, contentType, originalBytes, finalBytes: originalBytes, method: "none", note: "Already optimal" };
    }

    if (contentType.startsWith("video/")) {
      if (!(await isFfmpegAvailable())) {
        return {
          buffer,
          fileName,
          contentType,
          originalBytes,
          finalBytes: originalBytes,
          method: "none",
          note: "Video stored as uploaded: ffmpeg is not installed on this server, so no transcoding was applied.",
        };
      }
      // H.264 at CRF 28 with the same resolution keeps perceived quality while shrinking most recordings.
      const out = await runFfmpeg([
        "-i", "pipe:0",
        "-vcodec", "libx264",
        "-preset", "medium",
        "-crf", "28",
        "-vf", "scale='min(1920,iw)':-2",
        "-c:a", "aac",
        "-b:a", "96k",
        "-movflags", "+faststart",
        "-f", extension === "webm" ? "webm" : "mp4",
        "pipe:1",
      ]);
      if (out.length <= originalBytes * MIN_GAIN) {
        const newExt = extension === "webm" ? "webm" : "mp4";
        const newName = newExt === extension ? fileName : fileName.replace(/\.[^.]+$/, `.${newExt}`);
        return { buffer: out, fileName: newName, contentType: extension === "webm" ? "video/webm" : "video/mp4", originalBytes, finalBytes: out.length, method: "ffmpeg", note: "H.264 CRF 28" };
      }
      return { buffer, fileName, contentType, originalBytes, finalBytes: originalBytes, method: "none", note: "Already optimal" };
    }
  } catch (err) {
    // A failed compression must never reject a legitimate upload.
    console.warn("[AIEA compression] fell back to the original:", err instanceof Error ? err.message : err);
    return {
      buffer,
      fileName,
      contentType,
      originalBytes,
      finalBytes: originalBytes,
      method: "none",
      note: "Stored as uploaded",
    };
  }

  return { buffer, fileName, contentType, originalBytes, finalBytes: originalBytes, method: "none", note: "Text and data files are stored unchanged" };
}
