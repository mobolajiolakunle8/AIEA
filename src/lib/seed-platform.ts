import { db } from "@/db";
import {
  tutors,
  users,
  faculties,
  programmes,
  modules,
  lessons,
  liveSessions,
  communities,
  communityMemberships,
  communityPosts,
  certificateTemplates,
  siteContent,
  SyllabusWeek,
  QuizQuestion,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { DEFAULT_CERTIFICATE_FIELDS, CERTIFICATE_TEMPLATE_KEY } from "./certificate-template";
import { rebuildKnowledgeIndex } from "./rag";

const globalForPlatform = globalThis as typeof globalThis & {
  __aieaPlatformSeeded?: boolean;
};

interface TutorSeed {
  name: string;
  title: string;
  qualifications: string[];
  bio: string;
  email: string;
  country: string;
  avatarUrl: string;
}

const TUTOR_SEEDS: TutorSeed[] = [
  {
    name: "Prof. Kwame Mensah",
    title: "Dean of Applied Machine Learning & Engineering",
    qualifications: [
      "PhD, Machine Learning — Kwame Nkrumah University of Science & Technology",
      "MSc, Computer Science — University of Ghana",
      "AWS Certified Machine Learning – Specialty",
      "14 years leading production NLP and computer vision engineering teams",
    ],
    bio: "Machine learning systems researcher and software architect specialising in production language models, evaluation harnesses and retrieval architectures across Africa and Europe.",
    email: "kwame.mensah@aiea.academy",
    country: "Ghana",
    avatarUrl: "/images/instructor-mentor.jpg",
  },
  {
    name: "Dr. Amara Okafor",
    title: "Chair of AI Strategy & Executive Leadership",
    qualifications: [
      "PhD, Applied Economics — University of Nairobi",
      "MBA, Strategic Management",
      "ISO/IEC 42001 AI Management System Lead Implementer",
      "Advisor to banking and telecommunications boards on AI investment and ROI",
    ],
    bio: "Executive transformation advisor guiding boards, financial institutions and telecommunications leaders on measurable AI adoption, capital allocation and operating-model redesign.",
    email: "amara.okafor@aiea.academy",
    country: "Kenya",
    avatarUrl: "/images/faculty-leadership.jpg",
  },
  {
    name: "Eng. Tunde Bakare",
    title: "Principal Faculty, Data Systems & Enterprise MLOps",
    qualifications: [
      "BEng, Electrical & Electronics Engineering — Obafemi Awolowo University",
      "Google Cloud Professional Machine Learning Engineer",
      "Certified Kubernetes Administrator (CKA)",
      "Cloud infrastructure architect for large-scale inference platforms",
    ],
    bio: "Cloud infrastructure and data platform architect specialising in reproducible pipelines, model observability, canary deployment and enterprise telemetry.",
    email: "tunde.bakare@aiea.academy",
    country: "Nigeria",
    avatarUrl: "/images/hero-academy.jpg",
  },
  {
    name: "Dr. Ngozi Adeyemi",
    title: "Provost & Chair of Responsible AI Governance",
    qualifications: [
      "PhD, Public Policy & Technology Governance",
      "CIPP/E — Certified Information Privacy Professional (Europe)",
      "ISO/IEC 27001 Lead Auditor",
      "Former AI policy advisor to regional regulatory bodies",
    ],
    bio: "Policy and governance specialist overseeing curriculum rigour, quality assurance and AIEA's institutional standards for algorithmic accountability.",
    email: "admin@aiea.academy",
    country: "Nigeria / United Kingdom",
    avatarUrl: "/images/about-founders.jpg",
  },
  {
    name: "Ms. Fatima Bello",
    title: "Senior Faculty, Data Engineering & AI Product",
    qualifications: [
      "MSc, Data Engineering — University of Cape Town",
      "Microsoft Certified: Azure Data Engineer Associate",
      "Certified Scrum Product Owner (CSPO)",
      "Led analytics platform delivery across fintech and health data teams",
    ],
    bio: "Data engineering and product leader focused on trustworthy analytics pipelines, data contracts and translating model capability into shippable enterprise products.",
    email: "fatima.bello@aiea.academy",
    country: "South Africa",
    avatarUrl: "/images/student-learning.jpg",
  },
];

const TUTOR_ASSIGNMENTS: Record<string, string> = {
  "AIEA-101": "kwame.mensah@aiea.academy",
  "AIEA-104": "admin@aiea.academy",
  "AIEA-301": "kwame.mensah@aiea.academy",
  "AIEA-402": "amara.okafor@aiea.academy",
  "AIEA-320": "tunde.bakare@aiea.academy",
  "AIEA-250": "admin@aiea.academy",
  "AIEA-405": "amara.okafor@aiea.academy",
  "AIEA-325": "fatima.bello@aiea.academy",
};

const SITE_CONTENT_SEED: {
  key: string;
  section: string;
  label: string;
  value: string;
  fieldType: string;
}[] = [
  { key: "home.heroBadge", section: "Home", label: "Hero badge", value: "AIEA · LEARN. MASTER. EXCEL.", fieldType: "text" },
  {
    key: "home.heroHeadline",
    section: "Home",
    label: "Hero headline",
    value: "Global AI Education Built for Lasting Career Excellence.",
    fieldType: "textarea",
  },
  {
    key: "home.heroSubhead",
    section: "Home",
    label: "Hero subheading",
    value:
      "Artificial Intelligence Excellence Academy (AIEA) delivers rigorous, online-first applied AI engineering, executive strategy, and governance programmes designed for ambitious professionals and institutions worldwide.",
    fieldType: "textarea",
  },
  { key: "home.stat1Value", section: "Home", label: "Statistic 1 value", value: "4", fieldType: "text" },
  { key: "home.stat1Label", section: "Home", label: "Statistic 1 label", value: "Specialist Faculties", fieldType: "text" },
  { key: "home.stat2Value", section: "Home", label: "Statistic 2 value", value: "100%", fieldType: "text" },
  { key: "home.stat2Label", section: "Home", label: "Statistic 2 label", value: "Online Global Access", fieldType: "text" },
  { key: "home.stat3Value", section: "Home", label: "Statistic 3 value", value: "8", fieldType: "text" },
  { key: "home.stat3Label", section: "Home", label: "Statistic 3 label", value: "Programmes Across All Faculties", fieldType: "text" },
  {
    key: "home.pillar1Title",
    section: "Home",
    label: "Pillar 1 title",
    value: "Self-Paced & Instructor-Led Learning",
    fieldType: "text",
  },
  {
    key: "home.pillar1Body",
    section: "Home",
    label: "Pillar 1 body",
    value:
      "Begin immediately with free open-access modules or join live faculty-led cohorts featuring studio seminars, graded capstones, and personalized review.",
    fieldType: "textarea",
  },
  { key: "home.pillar2Title", section: "Home", label: "Pillar 2 title", value: "Dedicated Course Communities", fieldType: "text" },
  {
    key: "home.pillar2Body",
    section: "Home",
    label: "Pillar 2 body",
    value:
      "Submitting an application immediately unlocks your private programme community for faculty announcements, technical questions, and peer learning.",
    fieldType: "textarea",
  },
  {
    key: "home.pillar3Title",
    section: "Home",
    label: "Pillar 3 title",
    value: "Verifiable A4 Completion Credentials",
    fieldType: "text",
  },
  {
    key: "home.pillar3Body",
    section: "Home",
    label: "Pillar 3 body",
    value:
      "Graduates earn single-page A4 PDF Certificates bearing the founder's signature, a unique public verification ID and a scannable QR code.",
    fieldType: "textarea",
  },
  { key: "home.featuredTitle", section: "Home", label: "Featured section title", value: "Featured Programmes & Open Pathways", fieldType: "text" },
  {
    key: "home.featuredSubtitle",
    section: "Home",
    label: "Featured section subheading",
    value:
      "Start free with foundational AI literacy or advance through applied engineering, MLOps, executive strategy, and regulatory governance cohorts.",
    fieldType: "textarea",
  },
  { key: "home.lmsHeadline", section: "Home", label: "LMS section headline", value: "An Integrated Learning Management System Designed for Serious Practitioners.", fieldType: "textarea" },
  {
    key: "home.lmsBody",
    section: "Home",
    label: "LMS section body",
    value:
      "Every AIEA programme combines studio-grade video instruction, structured analytical guides, downloadable field checklists, auto-graded knowledge checks, live faculty clinics, and direct tutor feedback.",
    fieldType: "textarea",
  },
  { key: "home.enterpriseHeadline", section: "Home", label: "Enterprise section headline", value: "Upskill Your Organization or Partner with AIEA.", fieldType: "text" },
  {
    key: "home.enterpriseBody",
    section: "Home",
    label: "Enterprise section body",
    value:
      "From private 30-seat banking and telecom cohorts to university faculty collaborations, AIEA designs structured technical and governance training tailored to institutional outcomes.",
    fieldType: "textarea",
  },
  { key: "about.heroHeading", section: "About", label: "Hero heading", value: "LEARN. MASTER. EXCEL.", fieldType: "text" },
  {
    key: "about.heroBody1",
    section: "About",
    label: "Hero paragraph 1",
    value:
      "Founded as a global, online-first institution, Artificial Intelligence Excellence Academy (AIEA) exists to bridge the divide between rapid AI innovation and disciplined, accessible professional education.",
    fieldType: "textarea",
  },
  {
    key: "about.heroBody2",
    section: "About",
    label: "Hero paragraph 2",
    value:
      "From free open-access introductory courses to intensive applied engineering diplomas and executive strategy tracks, AIEA serves ambitious learners across Africa, Europe, the Americas, and Asia with uncompromising clarity and academic rigour.",
    fieldType: "textarea",
  },
  {
    key: "about.governanceHeading",
    section: "About",
    label: "Governance heading",
    value: "Our Commitment to Transparent Academic Standards",
    fieldType: "text",
  },
  { key: "faculties.heroHeading", section: "Faculties", label: "Hero heading", value: "Four Schools. One Standard of Excellence.", fieldType: "text" },
  {
    key: "faculties.heroBody",
    section: "Faculties",
    label: "Hero subheading",
    value:
      "Each AIEA faculty is led by experienced practitioners and educators bridging fundamental theory, production software engineering, strategic leadership, and ethical governance.",
    fieldType: "textarea",
  },
  { key: "programmes.heroHeading", section: "Programmes", label: "Hero heading", value: "Programmes & Open Pathways", fieldType: "text" },
  {
    key: "programmes.heroBody",
    section: "Programmes",
    label: "Hero subheading",
    value:
      "Filter by academic faculty, self-paced or instructor-led delivery, or start immediately with our zero-cost introductory courses.",
    fieldType: "textarea",
  },
  { key: "admissions.heroHeading", section: "Admissions", label: "Hero heading", value: "Admissions & Cohort Entry", fieldType: "text" },
  {
    key: "admissions.heroBody",
    section: "Admissions",
    label: "Hero subheading",
    value:
      "AIEA welcomes ambitious learners worldwide. Apply online in minutes—every accepted applicant gains immediate membership in their programme's private course community.",
    fieldType: "textarea",
  },
  { key: "resources.heroHeading", section: "Resources", label: "Hero heading", value: "AIEA Research & Learning Resources", fieldType: "text" },
  {
    key: "resources.heroBody",
    section: "Resources",
    label: "Hero subheading",
    value:
      "Practical field guides, evaluation checklists, and institutional governance briefings authored by AIEA faculty for practitioners worldwide.",
    fieldType: "textarea",
  },
  { key: "corporate.heroHeading", section: "Corporate Training", label: "Hero heading", value: "Workforce AI Capability Built Around Measurable ROI.", fieldType: "text" },
  {
    key: "corporate.heroBody",
    section: "Corporate Training",
    label: "Hero subheading",
    value:
      "AIEA partners with financial institutions, telecommunications operators, healthcare groups, and technology enterprises to deliver structured private cohorts tailored to your domain, stack, and regulatory posture.",
    fieldType: "textarea",
  },
  { key: "partnerships.heroHeading", section: "Partnerships", label: "Hero heading", value: "Institutional & Academic Partnerships", fieldType: "text" },
  {
    key: "partnerships.heroBody",
    section: "Partnerships",
    label: "Hero subheading",
    value:
      "We collaborate with universities, research centers, technology ecosystems, and development institutions to expand high-rigour AI education and scholarship access worldwide.",
    fieldType: "textarea",
  },
  { key: "contact.heroHeading", section: "Contact", label: "Hero heading", value: "AIEA Institutional Support Desk", fieldType: "text" },
  {
    key: "contact.heroBody",
    section: "Contact",
    label: "Hero subheading",
    value:
      "To protect learner privacy and guarantee auditable response tracking, all communication with AIEA happens securely within the website and routes directly to our Admin & Academic Operations Portal.",
    fieldType: "textarea",
  },
  { key: "faq.heroHeading", section: "FAQ", label: "Hero heading", value: "Frequently Asked Questions", fieldType: "text" },
  {
    key: "faq.heroBody",
    section: "FAQ",
    label: "Hero subheading",
    value: "Clear, transparent answers managed directly by the AIEA Academic Administration.",
    fieldType: "textarea",
  },
  { key: "verify.heroHeading", section: "Verify", label: "Hero heading", value: "Verify an AIEA Certificate", fieldType: "text" },
  {
    key: "verify.heroBody",
    section: "Verify",
    label: "Hero subheading",
    value:
      "Enter the unique verification ID printed on an AIEA Certificate of Completion to confirm recipient identity, programme title, issue date, and status.",
    fieldType: "textarea",
  },
  { key: "footer.tagline", section: "Footer", label: "Footer description", value: "Artificial Intelligence Excellence Academy is a global, online-first institution delivering accessible applied AI education, executive leadership tracks, and verifiable career credentials.", fieldType: "textarea" },
  {
    key: "footer.disclosure",
    section: "Footer",
    label: "Credential disclosure",
    value:
      "AIEA issues verifiable Certificates of Completion with unique public IDs and QR codes. Formal institutional accreditation pathways remain under active evaluation.",
    fieldType: "textarea",
  },
  {
    key: "site.seoDescription",
    section: "Site",
    label: "Default SEO description",
    value:
      "Artificial Intelligence Excellence Academy (AIEA) is a global, online-first institution delivering accessible AI education, applied diplomas, executive leadership tracks, and verifiable professional credentials.",
    fieldType: "textarea",
  },
  { key: "site.founderName", section: "Site", label: "Founder name", value: "Sam-Olakunle Mobolaji", fieldType: "text" },
  { key: "site.founderTitle", section: "Site", label: "Founder title", value: "Founder & Provost", fieldType: "text" },
  {
    key: "site.founderStatement",
    section: "Site",
    label: "Founder statement",
    value:
      "AIEA was founded so that ambitious professionals anywhere in the world can master applied artificial intelligence without leaving their careers or their communities behind.",
    fieldType: "textarea",
  },
];

const STANDARD_QUIZ: QuizQuestion[] = [
  {
    question: "What should be established before deploying a complex statistical or language model in production?",
    options: [
      "A simple deterministic baseline and explicit evaluation metrics",
      "A custom hardware cluster regardless of task volume",
      "Full automation without any human review gates",
      "Unstructured prompt changes without version tracking",
    ],
    correctIndex: 0,
    explanation: "A clear deterministic baseline and measurable metrics ensure complexity is justified by real performance gains.",
  },
  {
    question: "Which factor most frequently undermines AI reliability after initial deployment?",
    options: [
      "Using standard dark-mode IDE themes",
      "Distribution shift and lack of ongoing input/output monitoring",
      "Documenting model limitations transparently",
      "Conducting cross-validation before launch",
    ],
    correctIndex: 1,
    explanation: "Real-world data distributions evolve; continuous monitoring and governance prevent silent degradation.",
  },
  {
    question: "What is AIEA's formal position on its completion credentials?",
    options: [
      "They automatically confer a state-regulated university degree",
      "They verify curriculum mastery with unique public verification IDs while formal accreditation pathways remain under evaluation",
      "They expire after 30 days unless renewed",
      "They are issued anonymously without verification",
    ],
    correctIndex: 1,
    explanation: "AIEA issues transparent, verifiable certificates of completion while explicitly stating that formal accreditation remains under evaluation.",
  },
];

function standardSyllabus(weeks: [string, string, string[]][]): SyllabusWeek[] {
  return weeks.map(([week, title, topics]) => ({ week, title, topics }));
}

interface NewProgrammeSeed {
  slug: string;
  code: string;
  facultySlug: string;
  title: string;
  subtitle: string;
  level: string;
  deliveryMode: string;
  durationWeeks: number;
  weeklyHours: string;
  priceUsd: number;
  nextCohortDate: string;
  imageUrl: string;
  overview: string;
  outcomes: string[];
  prerequisites: string;
  syllabus: SyllabusWeek[];
  liveTitle: string;
  liveDescription: string;
  liveAt: string;
}

const NEW_PROGRAMMES: NewProgrammeSeed[] = [
  {
    slug: "ai-product-management-leadership",
    code: "AIEA-405",
    facultySlug: "school-ai-strategy",
    title: "AI Product Management & Delivery Leadership",
    subtitle:
      "Professional track for product managers and delivery leads translating model capability into trustworthy, shippable enterprise products.",
    level: "Professional Certificate",
    deliveryMode: "Hybrid",
    durationWeeks: 8,
    weeklyHours: "5–7 hrs/week",
    priceUsd: 890,
    nextCohortDate: "June 22, 2026",
    imageUrl: "/images/campus-partnerships.jpg",
    overview:
      "Bridging the persistent gap between data science output and shipped product, this hybrid track equips product managers, delivery leads and analysts to scope AI features responsibly, write measurable acceptance criteria, govern dataset quality, and lead cross-functional delivery without over-promising capability. Taught by Ms. Fatima Bello with fortnightly live delivery clinics.",
    outcomes: [
      "Translate a model capability into a product requirement with measurable acceptance criteria",
      "Scope data readiness and label-quality work before committing to a delivery date",
      "Design evaluation and rollback criteria for AI-assisted features in production",
      "Communicate realistic capability boundaries to executives and customers",
    ],
    prerequisites: "2+ years in product, delivery, analysis or engineering teams. No coding required.",
    syllabus: standardSyllabus([
      ["Weeks 1–2", "Scoping AI Products", ["Opportunity sizing and baseline definition", "Capability vs. feasibility mapping", "Failure-mode framing"]],
      ["Weeks 3–5", "Data, Evaluation & Governance", ["Data contracts and label quality", "Offline and online evaluation design", "Approval and rollback gates"]],
      ["Weeks 6–8", "Delivery Leadership & Capstone", ["Cross-functional planning", "Launch monitoring", "Capstone product brief defence"]],
    ]),
    liveTitle: "Live Delivery Clinic: Writing Acceptance Criteria for AI Features",
    liveDescription:
      "Interactive clinic drafting real acceptance criteria and evaluation gates for an AI-assisted product feature.",
    liveAt: "2026-06-29T16:00:00Z",
  },
  {
    slug: "applied-data-engineering-quality",
    code: "AIEA-325",
    facultySlug: "school-data-mlops",
    title: "Applied Data Engineering & Analytics Quality",
    subtitle:
      "Hybrid engineering track covering data contracts, pipeline testing, and analytics trust for teams feeding AI and reporting systems.",
    level: "Professional Certificate",
    deliveryMode: "Hybrid",
    durationWeeks: 8,
    weeklyHours: "6–8 hrs/week",
    priceUsd: 690,
    nextCohortDate: "June 29, 2026",
    imageUrl: "/images/corporate-training.jpg",
    overview:
      "Built for data engineers, analytics engineers and platform teams, this programme replaces fragile notebooks with tested, observable pipelines. Learners implement schema contracts, automated data tests, lineage tracking and freshness alerting, then defend a production-grade pipeline design in the capstone review.",
    outcomes: [
      "Define and enforce schema contracts that fail loudly on breaking change",
      "Write automated data tests covering freshness, uniqueness and referential integrity",
      "Implement lineage tracking and alerting for downstream consumers",
      "Design a pipeline architecture that survives schema evolution",
    ],
    prerequisites: "Working knowledge of SQL and one scripting language. Exposure to a cloud data warehouse is helpful.",
    syllabus: standardSyllabus([
      ["Weeks 1–3", "Data Contracts & Modelling", ["Schema contracts and versioning", "Dimensional and event modelling", "Idempotent ingestion"]],
      ["Weeks 4–6", "Testing, Lineage & Observability", ["Automated data test suites", "Lineage and impact analysis", "Freshness and volume alerting"]],
      ["Weeks 7–8", "Reliability & Capstone", ["Backfill and replay strategies", "Incident playbooks", "Capstone pipeline defence"]],
    ]),
    liveTitle: "Engineering Clinic: Designing a Data Contract That Fails Loudly",
    liveDescription:
      "Live walkthrough implementing a versioned schema contract with automated breaking-change detection.",
    liveAt: "2026-07-06T18:00:00Z",
  },
];

function lessonBody(prog: NewProgrammeSeed, index: number, kind: string): string {
  const pillars = [
    "distinguishing durable engineering principles from short-lived industry hype",
    "how high-performing African and global institutions structure delivery",
    "setting your personal learning cadence and assessment expectations",
  ];
  return `### ${prog.code} — Lesson ${index}.1\n\nThis ${kind} works through ${pillars[(index - 1) % pillars.length]}.\n\n#### Key Pillars\n- Reproducible systems over one-off notebooks\n- Transparent assumptions and documented limitations\n- Measurable professional capability, not familiarity\n\n#### Reflection\nBefore continuing, write down one measurable operational bottleneck in your organisation where disciplined intelligence systems could improve quality or speed.`;
}

async function seedNewProgramme(seed: NewProgrammeSeed): Promise<void> {
  const [existing] = await db
    .select({ id: programmes.id })
    .from(programmes)
    .where(eq(programmes.slug, seed.slug))
    .limit(1);
  if (existing) return;

  const [faculty] = await db
    .select({ id: faculties.id })
    .from(faculties)
    .where(eq(faculties.slug, seed.facultySlug))
    .limit(1);
  if (!faculty) return;

  const tutorEmail = TUTOR_ASSIGNMENTS[seed.code];
  const [tutor] = tutorEmail
    ? await db.select({ id: tutors.id }).from(tutors).where(eq(tutors.email, tutorEmail)).limit(1)
    : [];
  const [portalUser] = tutorEmail
    ? await db.select({ id: users.id }).from(users).where(eq(users.email, tutorEmail)).limit(1)
    : [];

  const [created] = await db
    .insert(programmes)
    .values({
      slug: seed.slug,
      facultyId: faculty.id,
      instructorId: portalUser?.id ?? null,
      tutorId: tutor?.id ?? null,
      title: seed.title,
      subtitle: seed.subtitle,
      code: seed.code,
      level: seed.level,
      deliveryMode: seed.deliveryMode,
      durationWeeks: seed.durationWeeks,
      weeklyHours: seed.weeklyHours,
      priceUsd: seed.priceUsd,
      isFree: false,
      featured: false,
      published: true,
      nextCohortDate: seed.nextCohortDate,
      imageUrl: seed.imageUrl,
      overview: seed.overview,
      outcomes: seed.outcomes,
      prerequisites: seed.prerequisites,
      syllabusSummary: seed.syllabus,
    })
    .returning();

  const moduleTitles = [
    { title: `Module 1: Core Conceptual Foundations — ${seed.code}`, description: "Establish clear mental models, terminology and foundational principles." },
    { title: "Module 2: Applied Systems & Structured Methodologies", description: "Translate principles into architectural decisions, case analysis and verified execution." },
    { title: "Module 3: Assessment, Capstone & Verification", description: "Demonstrate mastery through graded evaluation and applied workplace synthesis." },
  ];

  const createdModules = await db
    .insert(modules)
    .values(moduleTitles.map((m, i) => ({ programmeId: created.id, title: m.title, description: m.description, sortOrder: i + 1 })))
    .returning();

  let sortOrder = 1;
  for (const mod of createdModules) {
    const idx = createdModules.indexOf(mod) + 1;
    await db.insert(lessons).values([
      {
        moduleId: mod.id,
        programmeId: created.id,
        title: `${idx}.1 Opening Seminar: Architecture & Real-World Scope`,
        lessonType: "video",
        durationMinutes: 24,
        videoUrl: "studio-seminar-01",
        content: lessonBody(seed, idx, "studio lecture"),
        transcript: `Welcome to ${seed.code}. Our motto—Learn, Master, Excel—reflects a deliberate commitment to substance over spectacle. We focus on reproducible systems, transparent assumptions and measurable professional capability.`,
        downloadableTitle: `${seed.code} Syllabus & Study Planner.md`,
        downloadableContent: `# ${seed.title} (${seed.code})\n\n## Study Guide\n- Duration: ${seed.durationWeeks} weeks\n- Weekly commitment: ${seed.weeklyHours}\n- Delivery: ${seed.deliveryMode}\n\n## Learning Outcomes\n${seed.outcomes.map((o, i) => `${i + 1}. ${o}`).join("\n")}\n`,
        sortOrder: sortOrder++,
      },
      {
        moduleId: mod.id,
        programmeId: created.id,
        title: `${idx}.2 Structured Reading: Systems Thinking & Quality Control`,
        lessonType: "reading",
        durationMinutes: 18,
        content: `### Systems Thinking for Practitioners\n\nEvery effective initiative is a data, software and decision-governance system—never a standalone model.\n\n#### 1. Input integrity\nEstablish provenance, missingness checks and schema contracts before evaluating algorithmic performance.\n\n#### 2. Clear baselines\nBefore adopting any statistical or generative approach, establish a simple deterministic baseline. If a complex system does not measurably outperform it on holdout data, simplify.\n\n#### 3. Human oversight gates\nIdentify the cost of false positives versus false negatives in your specific domain.`,
        downloadableTitle: `${seed.code} Module ${idx} Field Checklist.txt`,
        downloadableContent: `AIEA FIELD CHECKLIST (${seed.code})\n====================================\n[ ] Problem framed with a clear metric\n[ ] Deterministic baseline documented\n[ ] Data provenance & privacy verified\n[ ] Failure modes & escalation mapped\n`,
        sortOrder: sortOrder++,
      },
      {
        moduleId: mod.id,
        programmeId: created.id,
        title: `${idx}.3 Case Lab: Production Trade-offs & Architecture`,
        lessonType: "video",
        durationMinutes: 32,
        videoUrl: "studio-case-lab-02",
        content: `### Applied Case Walkthrough\n\nWe dissect how a pan-African enterprise transitioned from manual triage to an auditable decision-support pipeline, examining modular verification steps, latency and unit cost per prediction, and transparent audit trails for regulatory review.`,
        transcript: "Let us examine the production architecture step by step. Notice first how every prediction carries confidence bounds and source attribution before reaching an analyst screen.",
        downloadableTitle: `${seed.code} Case Study Brief.md`,
        downloadableContent: `# Applied Case Study Brief — ${seed.title}\n\n## Scenario\nA regional institution processes 18,000 multilingual requests weekly and requires faster, auditable classification and response drafting.\n\n## Questions\n1. Which validation metrics matter most during rollout?\n2. Where should mandatory human sign-off remain?\n3. How do we monitor post-deployment drift weekly?\n`,
        sortOrder: sortOrder++,
      },
      {
        moduleId: mod.id,
        programmeId: created.id,
        title: `${idx}.4 Module Knowledge Assessment`,
        lessonType: "quiz",
        durationMinutes: 15,
        content: "Complete this graded assessment to verify your mastery. A score of at least 60% is required to pass; unlimited retakes are supported.",
        quizData: STANDARD_QUIZ,
        sortOrder: sortOrder++,
      },
      {
        moduleId: mod.id,
        programmeId: created.id,
        title: `${idx}.5 Applied Capstone Assignment`,
        lessonType: "assignment",
        durationMinutes: 45,
        content: "Submit your applied synthesis brief below. An AIEA tutor reviews it against clarity, technical soundness and practical governance.",
        assignmentPrompt: `Prepare a 250–500 word Applied Implementation Brief for ${seed.title}. Specify: (1) the real organisational problem addressed, (2) the data and architectural workflow, (3) evaluation metrics and baseline comparison, and (4) human oversight safeguards.`,
        downloadableTitle: `${seed.code} Capstone Rubric.md`,
        downloadableContent: `# Capstone Evaluation Rubric (${seed.code})\n- Problem Clarity & Realism (25%)\n- Technical / Strategic Soundness (35%)\n- Evaluation & Measurable Metrics (20%)\n- Governance & Human Safeguards (20%)\n`,
        sortOrder: sortOrder++,
      },
    ]);
  }

  await db.insert(liveSessions).values({
    programmeId: created.id,
    instructorId: portalUser?.id ?? null,
    title: seed.liveTitle,
    description: seed.liveDescription,
    scheduledAt: seed.liveAt,
    durationMinutes: 75,
    meetingRoomCode: `${seed.code}-LIVE1`,
    status: "upcoming",
  });

  const [community] = await db
    .insert(communities)
    .values({
      programmeId: created.id,
      slug: created.slug,
      name: `${seed.code} Cohort Community — ${seed.title}`,
      description: `Private academic and peer collaboration space exclusively for admitted applicants, enrolled learners, and tutors of ${seed.title}.`,
      guidelines:
        "Maintain respectful, constructive academic discourse. Cite evidence, protect confidential workplace data, and help peers reason through concepts rather than posting raw quiz answers.",
    })
    .returning();

  if (portalUser) {
    await db.insert(communityMemberships).values({ communityId: community.id, userId: portalUser.id, memberRole: "instructor" });
  }
  const [adminUser] = await db.select({ id: users.id }).from(users).where(eq(users.email, "admin@aiea.academy")).limit(1);
  if (adminUser) {
    await db
      .insert(communityMemberships)
      .values({ communityId: community.id, userId: adminUser.id, memberRole: "admin" })
      .onConflictDoNothing();
  }

  await db.insert(communityPosts).values({
    communityId: community.id,
    authorId: portalUser?.id ?? adminUser?.id ?? 1,
    category: "announcement",
    title: `Welcome to the ${seed.code} Learning Community`,
    body: `Welcome to our dedicated cohort space for **${seed.title}**. Introduce yourself below—share your current professional focus, your city or country, and what you aim to build or solve during this programme.\n\nAll announcements, live seminar links, office-hour threads and study resources are posted directly here.`,
    isPinned: true,
    upvotes: 9,
  });
}

/** Idempotent: seeds tutors, certificate template, website copy and remaining faculty programmes. */
export async function ensurePlatformContent(): Promise<void> {
  if (globalForPlatform.__aieaPlatformSeeded) return;
  try {
    // 1. Tutors with qualifications, linked to their portal accounts.
    for (const seed of TUTOR_SEEDS) {
      const [portalUser] = await db.select({ id: users.id }).from(users).where(eq(users.email, seed.email)).limit(1);
      const [existing] = await db.select({ id: tutors.id }).from(tutors).where(eq(tutors.email, seed.email)).limit(1);
      if (existing) {
        await db
          .update(tutors)
          .set({
            name: seed.name,
            title: seed.title,
            qualifications: seed.qualifications,
            bio: seed.bio,
            country: seed.country,
            avatarUrl: seed.avatarUrl,
            userId: portalUser?.id ?? null,
          })
          .where(eq(tutors.id, existing.id));
      } else {
        await db.insert(tutors).values({
          name: seed.name,
          title: seed.title,
          qualifications: seed.qualifications,
          bio: seed.bio,
          email: seed.email,
          country: seed.country,
          avatarUrl: seed.avatarUrl,
          userId: portalUser?.id ?? null,
        });
      }
    }

    // 2. Assign a tutor to every programme.
    const allProgrammes = await db.select({ id: programmes.id, code: programmes.code }).from(programmes);
    for (const prog of allProgrammes) {
      const email = TUTOR_ASSIGNMENTS[prog.code];
      if (!email) continue;
      const [tutor] = await db.select({ id: tutors.id }).from(tutors).where(eq(tutors.email, email)).limit(1);
      if (tutor) {
        await db
          .update(programmes)
          .set({ tutorId: tutor.id })
          .where(and(eq(programmes.id, prog.id), eq(programmes.code, prog.code)));
      }
    }

    // 3. Certificate template defaults (founder name and signature block).
    const [templateRow] = await db
      .select({ id: certificateTemplates.id })
      .from(certificateTemplates)
      .where(eq(certificateTemplates.key, CERTIFICATE_TEMPLATE_KEY))
      .limit(1);
    if (!templateRow) {
      const [adminUser] = await db.select({ id: users.id }).from(users).where(eq(users.email, "admin@aiea.academy")).limit(1);
      await db.insert(certificateTemplates).values({
        key: CERTIFICATE_TEMPLATE_KEY,
        fields: DEFAULT_CERTIFICATE_FIELDS as unknown as Record<string, string>,
        updatedBy: adminUser?.id ?? null,
      });
    }

    // 4. Editable website copy.
    for (const item of SITE_CONTENT_SEED) {
      await db
        .insert(siteContent)
        .values(item)
        .onConflictDoNothing();
    }

    // 5. Remaining faculty programmes with complete curriculum.
    for (const seed of NEW_PROGRAMMES) {
      await seedNewProgramme(seed);
    }

    globalForPlatform.__aieaPlatformSeeded = true;
  } catch (err) {
    console.error("[AIEA platform seed] failed:", err);
  }
}

/** Rebuilds the RAG index after content or curriculum changes. Safe to call repeatedly. */
export async function refreshKnowledgeIndex(): Promise<void> {
  try {
    await rebuildKnowledgeIndex();
  } catch {
    // ignore
  }
}
