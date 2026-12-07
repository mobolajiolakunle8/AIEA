import { db } from "@/db";
import {
  knowledgeChunks,
  programmes,
  faculties,
  cmsContent,
  SyllabusWeek,
} from "@/db/schema";
import { eq, count } from "drizzle-orm";

const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "and",
  "or",
  "of",
  "to",
  "in",
  "for",
  "on",
  "with",
  "is",
  "are",
  "how",
  "what",
  "can",
  "do",
  "does",
  "i",
  "you",
  "we",
  "they",
  "about",
  "tell",
  "me",
  "my",
  "your",
  "this",
  "that",
  "at",
  "by",
  "from",
  "as",
]);

export function tokenizeText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

// Lightweight deterministic 64-dim hashed bag-of-ngrams vector for offline/sandbox semantic similarity
export function computeLocalSemanticVector(text: string): number[] {
  const dim = 64;
  const vec = new Array<number>(dim).fill(0);
  const tokens = tokenizeText(text);
  for (const tok of tokens) {
    let h = 2166136261;
    for (let i = 0; i < tok.length; i++) {
      h ^= tok.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const idx = Math.abs(h) % dim;
    vec[idx] += 1;
    // bigrams
    if (tok.length > 3) {
      for (let i = 0; i < tok.length - 2; i++) {
        const sub = tok.slice(i, i + 3);
        let sh = 2166136261;
        for (let j = 0; j < sub.length; j++) {
          sh ^= sub.charCodeAt(j);
          sh = Math.imul(sh, 16777619);
        }
        vec[Math.abs(sh) % dim] += 0.35;
      }
    }
  }
  const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0)) || 1;
  return vec.map((v) => Number((v / norm).toFixed(5)));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

export async function rebuildKnowledgeIndex(): Promise<number> {
  const [allProgs, allCms] = await Promise.all([
    db
      .select({ prog: programmes, fac: faculties })
      .from(programmes)
      .innerJoin(faculties, eq(programmes.facultyId, faculties.id))
      .where(eq(programmes.published, true)),
    db.select().from(cmsContent),
  ]);

  const chunksToUpsert: {
    sourceType: string;
    sourceRef: string;
    title: string;
    content: string;
    linkUrl: string;
  }[] = [];

  // Institutional baseline policies
  chunksToUpsert.push(
    {
      sourceType: "policy",
      sourceRef: "policy-identity",
      title: "AIEA Identity & Global Positioning",
      content:
        "Artificial Intelligence Excellence Academy (AIEA) — Tagline: LEARN. MASTER. EXCEL. Global, online-first institution delivering accessible AI education, free introductory courses, applied diplomas, and executive strategy programmes.",
      linkUrl: "/about",
    },
    {
      sourceType: "policy",
      sourceRef: "policy-accreditation",
      title: "Certificate Verification & Accreditation Posture",
      content:
        "AIEA issues transparent, downloadable Certificates of Completion with unique public verification IDs and QR codes verifiable at /verify. Formal institutional accreditation pathways remain under active evaluation; AIEA does not claim formal university accreditation.",
      linkUrl: "/verify",
    },
    {
      sourceType: "policy",
      sourceRef: "policy-communities",
      title: "Private Student Communities & Admissions Onboarding",
      content:
        "Every programme has a dedicated private Student Community. Submitting an admissions application (after email verification) automatically unlocks membership in that programme's community. Access to each community is strictly restricted to its applicants, enrolled students, and faculty.",
      linkUrl: "/communities",
    },
    {
      sourceType: "policy",
      sourceRef: "policy-communications",
      title: "Centralised Support & Messaging Policy",
      content:
        "All institutional enquiries, admissions questions, corporate training proposals, partnerships, and technical support operate exclusively inside the AIEA website and route directly into the Admin Portal. No personal emails are exposed publicly.",
      linkUrl: "/contact",
    }
  );

  for (const { prog, fac } of allProgs) {
    const outcomes = Array.isArray(prog.outcomes) ? (prog.outcomes as string[]) : [];
    const syllabus = Array.isArray(prog.syllabusSummary)
      ? (prog.syllabusSummary as SyllabusWeek[])
      : [];

    chunksToUpsert.push({
      sourceType: "programme",
      sourceRef: `prog-${prog.code}`,
      title: `${prog.code}: ${prog.title}`,
      content: `Programme ${prog.code} (${prog.title}) in ${fac.name}. Level: ${prog.level}. Delivery Mode: ${prog.deliveryMode}. Duration: ${prog.durationWeeks} weeks (${prog.weeklyHours}). Tuition: ${prog.isFree ? "Free Open Access ($0)" : `$${prog.priceUsd} USD`}. Next Cohort: ${prog.nextCohortDate}. Prerequisites: ${prog.prerequisites}. Overview: ${prog.overview}`,
      linkUrl: `/programmes/${prog.slug}`,
    });

    if (outcomes.length > 0 || syllabus.length > 0) {
      chunksToUpsert.push({
        sourceType: "syllabus",
        sourceRef: `syllabus-${prog.code}`,
        title: `${prog.code} Syllabus & Learning Outcomes`,
        content: `Learning Outcomes for ${prog.code} (${prog.title}): ${outcomes.join("; ")}. Weekly Syllabus: ${syllabus
          .map((w) => `${w.week} (${w.title}): ${w.topics.join(", ")}`)
          .join(" | ")}`,
        linkUrl: `/programmes/${prog.slug}`,
      });
    }
  }

  for (const item of allCms) {
    chunksToUpsert.push({
      sourceType: item.category,
      sourceRef: `cms-${item.key}`,
      title: item.title,
      content: item.content,
      linkUrl: item.category === "faq" ? "/faq" : "/resources",
    });
  }

  for (const chunk of chunksToUpsert) {
    const combined = `${chunk.title} ${chunk.content}`;
    const keywords = Array.from(new Set(tokenizeText(combined))).slice(0, 40);
    const embedding = computeLocalSemanticVector(combined);

    const [existing] = await db
      .select({ id: knowledgeChunks.id })
      .from(knowledgeChunks)
      .where(eq(knowledgeChunks.sourceRef, chunk.sourceRef))
      .limit(1);

    if (existing) {
      await db
        .update(knowledgeChunks)
        .set({
          sourceType: chunk.sourceType,
          title: chunk.title,
          content: chunk.content,
          linkUrl: chunk.linkUrl,
          keywords,
          embedding,
          updatedAt: new Date(),
        })
        .where(eq(knowledgeChunks.id, existing.id));
    } else {
      await db.insert(knowledgeChunks).values({
        sourceType: chunk.sourceType,
        sourceRef: chunk.sourceRef,
        title: chunk.title,
        content: chunk.content,
        linkUrl: chunk.linkUrl,
        keywords,
        embedding,
      });
    }
  }

  return chunksToUpsert.length;
}

export interface RetrievedChunk {
  sourceType: string;
  sourceRef: string;
  title: string;
  content: string;
  linkUrl: string | null;
  score: number;
}

export async function retrieveKnowledgeChunks(
  query: string,
  topK = 5
): Promise<RetrievedChunk[]> {
  const [{ value }] = await db
    .select({ value: count() })
    .from(knowledgeChunks);
  if (Number(value) === 0) {
    await rebuildKnowledgeIndex();
  }

  const allChunks = await db.select().from(knowledgeChunks);
  const queryVec = computeLocalSemanticVector(query);
  const queryTokens = tokenizeText(query);
  const queryLower = query.toLowerCase();

  const scored = allChunks.map((ch) => {
    const emb = (ch.embedding || []) as number[];
    const sim = cosineSimilarity(queryVec, emb);

    const chunkKws = new Set((ch.keywords || []) as string[]);
    let keywordOverlap = 0;
    for (const qt of queryTokens) {
      if (chunkKws.has(qt)) keywordOverlap += 1;
      if (ch.title.toLowerCase().includes(qt)) keywordOverlap += 0.6;
    }

    // Strong boost for direct programme code match (e.g. aiea-301)
    let exactCodeBoost = 0;
    const codeMatch = queryLower.match(/aiea-\d{3}/);
    if (codeMatch && ch.sourceRef.toLowerCase().includes(codeMatch[0])) {
      exactCodeBoost = 1.5;
    }

    const totalScore = sim * 0.55 + Math.min(1, keywordOverlap * 0.22) + exactCodeBoost;

    return {
      sourceType: ch.sourceType,
      sourceRef: ch.sourceRef,
      title: ch.title,
      content: ch.content,
      linkUrl: ch.linkUrl,
      score: Number(totalScore.toFixed(4)),
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}
