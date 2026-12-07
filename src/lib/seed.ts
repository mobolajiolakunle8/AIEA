import { db } from "@/db";
import {
  users,
  faculties,
  programmes,
  modules,
  lessons,
  liveSessions,
  applications,
  enrollments,
  lessonProgress,
  assignmentSubmissions,
  payments,
  communities,
  communityMemberships,
  communityPosts,
  communityReplies,
  certificates,
  supportMessages,
  notifications,
  cmsContent,
  analyticsEvents,
} from "@/db/schema";
import { hashPassword } from "./auth";
import { ensurePlatformContent } from "./seed-platform";
import { count } from "drizzle-orm";

const globalForSeed = globalThis as typeof globalThis & {
  __aieaSeedPromise?: Promise<void> | null;
  __aieaSeeded?: boolean;
};

export async function ensureSeeded(): Promise<void> {
  if (globalForSeed.__aieaSeeded) return;
  if (globalForSeed.__aieaSeedPromise) {
    await globalForSeed.__aieaSeedPromise;
    return;
  }

  globalForSeed.__aieaSeedPromise = (async () => {
    try {
      const [{ value: userCount }] = await db
        .select({ value: count() })
        .from(users);
      if (Number(userCount) > 0) {
        // Existing database: still ensure tutors, certificate template and website copy are present.
        await ensurePlatformContent();
        globalForSeed.__aieaSeeded = true;
        return;
      }

      // 1. Seed Users
      const [adminUser, profKwame, drAmara, engTunde, studentZainab, studentChidi, studentThandiwe] =
        await db
          .insert(users)
          .values([
            {
              name: "Dr. Ngozi Adeyemi",
              email: "admin@aiea.academy",
              passwordHash: hashPassword("AieaAdmin2026!"),
              role: "admin",
              country: "Nigeria / United Kingdom",
              title: "Provost & Director of Academic Governance",
              bio: "Former AI policy advisor and academic director overseeing AIEA curriculum rigour, quality assurance, and global institutional standards.",
              avatarUrl: "/images/about-founders.jpg",
              preferredLang: "en",
              preferredCurrency: "USD",
              emailVerified: true,
            },
            {
              name: "Prof. Kwame Mensah",
              email: "kwame.mensah@aiea.academy",
              passwordHash: hashPassword("AieaTeach2026!"),
              role: "instructor",
              country: "Ghana",
              title: "Dean, School of Applied Machine Learning & Engineering",
              bio: "Machine learning systems researcher and software architect with 14 years leading production NLP and computer vision engineering teams across Africa and Europe.",
              avatarUrl: "/images/instructor-mentor.jpg",
              preferredLang: "en",
              preferredCurrency: "USD",
              emailVerified: true,
            },
            {
              name: "Dr. Amara Okafor",
              email: "amara.okafor@aiea.academy",
              passwordHash: hashPassword("AieaTeach2026!"),
              role: "instructor",
              country: "Kenya",
              title: "Chair, AI Strategy & Executive Leadership",
              bio: "Executive transformation advisor guiding boards, financial institutions, and telecommunications leaders on measurable AI adoption and ROI.",
              avatarUrl: "/images/faculty-engineering.jpg",
              preferredLang: "en",
              preferredCurrency: "USD",
              emailVerified: true,
            },
            {
              name: "Eng. Tunde Bakare",
              email: "tunde.bakare@aiea.academy",
              passwordHash: hashPassword("AieaTeach2026!"),
              role: "instructor",
              country: "Nigeria",
              title: "Principal Faculty, Data Systems & Enterprise MLOps",
              bio: "Cloud infrastructure and data platform architect specializing in scalable data pipelines, model observability, and enterprise inference.",
              avatarUrl: "/images/hero-academy.jpg",
              preferredLang: "en",
              preferredCurrency: "USD",
              emailVerified: true,
            },
            {
              name: "Zainab Diallo",
              email: "student@aiea.academy",
              passwordHash: hashPassword("AieaLearn2026!"),
              role: "student",
              country: "Senegal",
              title: "Senior Quantitative Risk Analyst",
              bio: "Financial analytics specialist building automated risk intelligence and applied AI pipelines across Francophone West Africa.",
              avatarUrl: "/images/student-learning.jpg",
              preferredLang: "en",
              preferredCurrency: "USD",
              emailVerified: true,
            },
            {
              name: "Chidi Nwosu",
              email: "chidi.nwosu@aiea.academy",
              passwordHash: hashPassword("AieaLearn2026!"),
              role: "student",
              country: "Nigeria",
              title: "Backend Software Engineer",
              bio: "Systems developer transitioning into production machine learning engineering and retrieval-augmented enterprise architectures.",
              avatarUrl: "/images/hero-academy.jpg",
              preferredLang: "en",
              preferredCurrency: "USD",
              emailVerified: true,
            },
            {
              name: "Thandiwe Moyo",
              email: "thandiwe.moyo@aiea.academy",
              passwordHash: hashPassword("AieaLearn2026!"),
              role: "student",
              country: "South Africa",
              title: "Head of Digital Product",
              bio: "Product executive leading enterprise AI workflows and governance readiness in fintech.",
              avatarUrl: "/images/faculty-leadership.jpg",
              preferredLang: "en",
              preferredCurrency: "USD",
              emailVerified: true,
            },
          ])
          .returning();

      // 2. Seed Faculties
      const [facMl, facStrategy, facData, facGov] = await db
        .insert(faculties)
        .values([
          {
            slug: "school-applied-ml",
            name: "School of Applied Machine Learning & Engineering",
            shortName: "Applied ML & Engineering",
            deanName: "Prof. Kwame Mensah",
            deanTitle: "Dean of Applied AI Engineering",
            description:
              "Builds mathematical intuition, software discipline, and production capability across statistical machine learning, deep learning, and large language model engineering.",
            mission:
              "Equip engineers globally to architect reliable, observable, and cost-efficient AI systems.",
            imageUrl: "/images/faculty-engineering.jpg",
            sortOrder: 1,
          },
          {
            slug: "school-ai-strategy",
            name: "School of AI Strategy & Executive Leadership",
            shortName: "AI Strategy & Leadership",
            deanName: "Dr. Amara Okafor",
            deanTitle: "Chair of Executive AI Strategy",
            description:
              "Prepares senior executives, founders, product leaders, and public-sector directors to evaluate AI investments, restructure workflows, and lead ethical digital transformation.",
            mission:
              "Bridge boardroom decision-making with practical technical reality.",
            imageUrl: "/images/faculty-leadership.jpg",
            sortOrder: 2,
          },
          {
            slug: "school-data-mlops",
            name: "School of Data Systems & Enterprise MLOps",
            shortName: "Data Systems & MLOps",
            deanName: "Eng. Tunde Bakare",
            deanTitle: "Principal Faculty of Data & MLOps",
            description:
              "Focuses on cloud data architecture, feature engineering, distributed pipelines, CI/CD for models, and enterprise telemetry.",
            mission:
              "Turn fragile experimental notebooks into resilient institutional infrastructure.",
            imageUrl: "/images/corporate-training.jpg",
            sortOrder: 3,
          },
          {
            slug: "school-responsible-ai",
            name: "School of Responsible AI & Policy Governance",
            shortName: "Responsible AI & Governance",
            deanName: "Dr. Ngozi Adeyemi",
            deanTitle: "Provost & Chair of AI Governance",
            description:
              "Examines algorithmic fairness, privacy engineering, global AI regulation, institutional audit frameworks, and socio-economic accountability.",
            mission:
              "Ensure artificial intelligence serves human dignity, transparency, and institutional trust.",
            imageUrl: "/images/campus-partnerships.jpg",
            sortOrder: 4,
          },
        ])
        .returning();

      // 3. Seed Programmes (2 Free Self-Paced + 4 Paid Professional / Executive)
      const [progFoundations, progEthics, progMlDiploma, progExecStrategy, progMlops, progGovernance] =
        await db
          .insert(programmes)
          .values([
            {
              slug: "ai-foundations-free",
              facultyId: facMl.id,
              instructorId: profKwame.id,
              title: "Foundations of Artificial Intelligence & Modern Workflows",
              subtitle:
                "A rigorous, accessible introductory pathway into how machine learning, neural networks, and modern AI systems create real-world value.",
              code: "AIEA-101",
              level: "Introductory",
              deliveryMode: "Self-Paced",
              durationWeeks: 4,
              weeklyHours: "3–4 hrs/week",
              priceUsd: 0,
              isFree: true,
              featured: true,
              published: true,
              nextCohortDate: "Start Immediately (Self-Paced)",
              imageUrl: "/images/student-learning.jpg",
              overview:
                "Designed for curious professionals, university graduates, and career-switchers worldwide, this open-access introductory programme demystifies machine learning, foundation models, prompt architecture, and workflow integration without hype. Learners complete hands-on conceptual labs, graded knowledge checks, and earn a verifiable AIEA Foundations Certificate.",
              outcomes: [
                "Distinguish supervised learning, unsupervised clustering, and modern generative foundation models accurately",
                "Design structured evaluation criteria for AI workflows across business and analytical tasks",
                "Identify data quality bottlenecks, hallucination risks, and practical human-in-the-loop controls",
                "Build a documented personal AI workflow audit ready for portfolio or workplace review",
              ],
              prerequisites:
                "No prior programming required. Comfortable working with spreadsheets and analytical thinking.",
              syllabusSummary: [
                {
                  week: "Week 1",
                  title: "How Machine Intelligence Actually Works",
                  topics: [
                    "From rules-based software to statistical learning",
                    "Features, labels, training vs. inference",
                    "Evaluating accuracy, precision, and real-world trade-offs",
                  ],
                },
                {
                  week: "Week 2",
                  title: "Foundation Models & Language Reasoning",
                  topics: [
                    "Tokens, context windows, and probability distributions",
                    "Structured prompting vs. ad-hoc chat",
                    "Retrieval augmentation concepts in plain English",
                  ],
                },
                {
                  week: "Week 3",
                  title: "Practical AI Workflows & Assessment",
                  topics: [
                    "Mapping repetitive organizational tasks safely",
                    "Verification checklists and human review gates",
                    "Capstone workflow audit submission",
                  ],
                },
              ],
            },
            {
              slug: "responsible-ai-essentials-free",
              facultyId: facGov.id,
              instructorId: adminUser.id,
              title: "Introduction to Responsible AI & Organisational Ethics",
              subtitle:
                "Free open-access primer on algorithmic accountability, privacy safeguards, and global AI risk literacy.",
              code: "AIEA-104",
              level: "Introductory",
              deliveryMode: "Self-Paced",
              durationWeeks: 3,
              weeklyHours: "2–3 hrs/week",
              priceUsd: 0,
              isFree: true,
              featured: true,
              published: true,
              nextCohortDate: "Start Immediately (Self-Paced)",
              imageUrl: "/images/campus-partnerships.jpg",
              overview:
                "This open introductory course equips managers, technologists, educators, and policy practitioners with practical frameworks to assess fairness, consent, data provenance, and operational accountability before deploying AI tools.",
              outcomes: [
                "Recognize dataset representation bias across diverse regional and linguistic contexts",
                "Apply a 5-point institutional risk screening rubric to third-party AI vendors",
                "Understand consent, confidentiality, and intellectual property boundaries in workplace AI",
              ],
              prerequisites: "Open to all global learners. No technical background required.",
              syllabusSummary: [
                {
                  week: "Week 1",
                  title: "Fairness, Representation & Regional Context",
                  topics: [
                    "Why training distributions matter in African and global markets",
                    "Measurement bias vs. deployment context mismatch",
                  ],
                },
                {
                  week: "Week 2",
                  title: "Privacy, Confidentiality & Institutional Trust",
                  topics: [
                    "PII leakage and enterprise usage policies",
                    "Transparent disclosure to clients and students",
                  ],
                },
                {
                  week: "Week 3",
                  title: "Vendor Screening & Accountability",
                  topics: [
                    "Auditing claims vs. verifiable model cards",
                    "Final assessment & certificate completion",
                  ],
                },
              ],
            },
            {
              slug: "applied-ml-llm-diploma",
              facultyId: facMl.id,
              instructorId: profKwame.id,
              title: "Applied Machine Learning & LLM Engineering Diploma",
              subtitle:
                "Intensive cohort-based programme mastering predictive modelling, vector retrieval, fine-tuning, and production AI systems.",
              code: "AIEA-301",
              level: "Applied Diploma",
              deliveryMode: "Instructor-Led",
              durationWeeks: 12,
              weeklyHours: "8–10 hrs/week",
              priceUsd: 1250,
              isFree: false,
              featured: true,
              published: true,
              nextCohortDate: "May 18, 2026",
              imageUrl: "/images/faculty-engineering.jpg",
              overview:
                "AIEA's flagship engineering diploma combines weekly live seminars with Prof. Kwame Mensah, production Python laboratories, rigorous code reviews, and an industry capstone. Graduates leave able to build end-to-end machine learning services and grounded Retrieval-Augmented Generation (RAG) applications.",
              outcomes: [
                "Train, validate, and calibrate tabular, classification, and forecasting models using Python and Scikit-Learn",
                "Architect production Retrieval-Augmented Generation (RAG) services with deterministic citation grounding",
                "Implement automated LLM evaluation harnesses measuring faithfulness, latency, and unit economics",
                "Deploy containerized inference APIs with structured logging and drift alerts",
              ],
              prerequisites:
                "Intermediate Python proficiency and familiarity with relational data or REST APIs.",
              syllabusSummary: [
                {
                  week: "Weeks 1–4",
                  title: "Statistical Machine Learning & Validation Discipline",
                  topics: [
                    "Feature engineering and leakage prevention",
                    "Gradient boosting, regularization, and cross-validation",
                    "Error analysis and calibration in financial & health datasets",
                  ],
                },
                {
                  week: "Weeks 5–8",
                  title: "Deep Learning, Embeddings & Grounded RAG Systems",
                  topics: [
                    "Dense vs. hybrid search architectures",
                    "Chunking, reranking, and hallucination mitigation",
                    "Tool calling and structured JSON outputs",
                  ],
                },
                {
                  week: "Weeks 9–12",
                  title: "Evaluation, Deployment & Capstone Defence",
                  topics: [
                    "Latency optimization and cost governance",
                    "Automated evaluation pipelines",
                    "Live capstone architectural review with faculty",
                  ],
                },
              ],
            },
            {
              slug: "executive-ai-strategy",
              facultyId: facStrategy.id,
              instructorId: drAmara.id,
              title: "Executive Certificate in AI Strategy & Transformation",
              subtitle:
                "Boardroom-level programme for directors, founders, and senior managers leading AI-enabled organizational performance.",
              code: "AIEA-402",
              level: "Executive Track",
              deliveryMode: "Instructor-Led",
              durationWeeks: 6,
              weeklyHours: "5–6 hrs/week",
              priceUsd: 1650,
              isFree: false,
              featured: true,
              published: true,
              nextCohortDate: "June 1, 2026",
              imageUrl: "/images/faculty-leadership.jpg",
              overview:
                "Led by Dr. Amara Okafor, this executive track replaces vague hype with rigorous capital allocation, operating-model redesign, build-vs-buy economics, and talent governance. Participants analyze real case studies from African banking, telecoms, healthcare, and global logistics.",
              outcomes: [
                "Construct an executive 18-month AI transformation roadmap tied to unit economics and KPIs",
                "Evaluate build, fine-tune, and SaaS procurement choices with realistic TCO models",
                "Establish cross-functional AI governance committees across legal, security, and operations",
                "Lead workforce capability transitions transparently and productively",
              ],
              prerequisites:
                "5+ years of management, product, consulting, or executive leadership experience.",
              syllabusSummary: [
                {
                  week: "Weeks 1–2",
                  title: "Economics of AI & Value Chain Mapping",
                  topics: [
                    "Identifying high-ROI bottlenecks vs. vanity pilots",
                    "Data readiness as a competitive moat",
                  ],
                },
                {
                  week: "Weeks 3–4",
                  title: "Operating Model, Talent & Procurement",
                  topics: [
                    "Structuring central vs. embedded AI teams",
                    "Vendor due diligence and SLA design",
                  ],
                },
                {
                  week: "Weeks 5–6",
                  title: "Risk Governance & Board Presentation",
                  topics: [
                    "Executive risk dashboards",
                    "Live boardroom pitch simulation",
                  ],
                },
              ],
            },
            {
              slug: "enterprise-data-mlops",
              facultyId: facData.id,
              instructorId: engTunde.id,
              title: "Production Data Engineering & Enterprise MLOps",
              subtitle:
                "Hybrid systems track covering feature stores, model registries, CI/CD automation, and real-time observability.",
              code: "AIEA-320",
              level: "Professional Certificate",
              deliveryMode: "Hybrid",
              durationWeeks: 10,
              weeklyHours: "6–8 hrs/week",
              priceUsd: 980,
              isFree: false,
              featured: false,
              published: true,
              nextCohortDate: "June 15, 2026",
              imageUrl: "/images/corporate-training.jpg",
              overview:
                "Combine structured self-paced architecture labs with fortnightly live engineering clinics led by Eng. Tunde Bakare. Built for data engineers and DevOps practitioners scaling AI systems reliably.",
              outcomes: [
                "Design reproducible training and batch inference pipelines using modern orchestration",
                "Implement automated model testing, canary rollouts, and data drift alerts",
                "Optimize inference throughput and cloud GPU/CPU spend",
              ],
              prerequisites:
                "Working knowledge of SQL, Linux command line, Git, and container concepts.",
              syllabusSummary: [
                {
                  week: "Weeks 1–4",
                  title: "Data Contracts & Feature Pipelines",
                  topics: ["Schema validation", "Feature reproducibility", "Lineage tracking"],
                },
                {
                  week: "Weeks 5–7",
                  title: "Model Packaging, CI/CD & Serving",
                  topics: ["Containerized inference", "Canary deployments", "Batch vs. streaming"],
                },
                {
                  week: "Weeks 8–10",
                  title: "Telemetry, Drift & Reliability Engineering",
                  topics: ["Latency SLOs", "Prediction drift monitoring", "Incident playbooks"],
                },
              ],
            },
            {
              slug: "ai-governance-compliance",
              facultyId: facGov.id,
              instructorId: adminUser.id,
              title: "AI Governance, Risk & Regulatory Compliance",
              subtitle:
                "Comprehensive specialist programme for risk officers, legal counsel, and compliance leads building auditable AI controls.",
              code: "AIEA-250",
              level: "Professional Certificate",
              deliveryMode: "Instructor-Led",
              durationWeeks: 8,
              weeklyHours: "4–6 hrs/week",
              priceUsd: 750,
              isFree: false,
              featured: false,
              published: true,
              nextCohortDate: "June 8, 2026",
              imageUrl: "/images/instructor-mentor.jpg",
              overview:
                "Examine global regulatory developments (EU AI Act, NIST AI RMF, African Union Continental AI Strategy, ISO/IEC 42001) and build practical documentation, impact assessments, and model audit workflows.",
              outcomes: [
                "Draft institutional AI Acceptable Use and Model Risk Management policies",
                "Conduct algorithmic impact and bias audits across regulated sectors",
                "Align enterprise governance with international standards and emerging continental frameworks",
              ],
              prerequisites:
                "Background in compliance, legal, audit, risk, technology management, or public policy.",
              syllabusSummary: [
                {
                  week: "Weeks 1–3",
                  title: "Global & Continental Regulatory Architecture",
                  topics: ["Risk tiering frameworks", "Cross-border data governance"],
                },
                {
                  week: "Weeks 4–6",
                  title: "Model Risk Auditing & Documentation",
                  topics: ["Model cards & datasheets", "Red-teaming governance"],
                },
                {
                  week: "Weeks 7–8",
                  title: "Institutional Policy Capstone",
                  topics: ["Board reporting templates", "Audit simulation"],
                },
              ],
            },
          ])
          .returning();

      // 4. Seed Modules & Lessons for ALL 6 Programmes
      const allProgrammes = [
        progFoundations,
        progEthics,
        progMlDiploma,
        progExecStrategy,
        progMlops,
        progGovernance,
      ];

      const lessonsByProgSlug: Record<string, (typeof lessons.$inferSelect)[]> = {};

      for (const prog of allProgrammes) {
        const [mod1, mod2, mod3] = await db
          .insert(modules)
          .values([
            {
              programmeId: prog.id,
              title: `Module 1: Core Conceptual Foundations — ${prog.code}`,
              description:
                "Establish clear mental models, institutional terminology, and foundational principles.",
              sortOrder: 1,
            },
            {
              programmeId: prog.id,
              title: `Module 2: Applied Systems & Structured Methodologies`,
              description:
                "Translate principles into practical architectural decisions, case analysis, and verified execution.",
              sortOrder: 2,
            },
            {
              programmeId: prog.id,
              title: `Module 3: Assessment, Capstone & Verification`,
              description:
                "Demonstrate mastery through graded evaluation and applied workplace synthesis.",
              sortOrder: 3,
            },
          ])
          .returning();

        const insertedLessons = await db
          .insert(lessons)
          .values([
            {
              moduleId: mod1.id,
              programmeId: prog.id,
              title: `1.1 Opening Seminar: Architecture & Real-World Scope`,
              lessonType: "video",
              durationMinutes: 24,
              videoUrl: "studio-seminar-01",
              content: `### Welcome to ${prog.title}\n\nIn this opening studio lecture, your faculty lead outlines the core analytical frameworks you will master throughout **${prog.code}**.\n\n#### Key Pillars Covered\n- Distinguishing durable engineering principles from short-lived industry hype.\n- Understanding how high-performing African and global institutions structure AI delivery.\n- Setting your personal weekly learning cadence and assessment expectations.\n\n#### Reflection Prompt\nBefore proceeding to the reading guide, write down one measurable operational bottleneck in your organization or domain where disciplined intelligence systems could improve quality or speed.`,
              transcript:
                "Welcome to Artificial Intelligence Excellence Academy. Our motto—Learn, Master, Excel—reflects a deliberate commitment to substance over spectacle. Over the coming modules, we focus on reproducible systems, transparent assumptions, and measurable professional capability...",
              downloadableTitle: `${prog.code} Syllabus & Study Planner.md`,
              downloadableContent: `# ${prog.title} (${prog.code})\n\n## Weekly Study Guide\n- Duration: ${prog.durationWeeks} weeks\n- Weekly Commitment: ${prog.weeklyHours}\n- Delivery Mode: ${prog.deliveryMode}\n\n## Core Learning Outcomes\n${(prog.outcomes as string[]).map((o, i) => `${i + 1}. ${o}`).join("\n")}\n\n## Recommended Study Routine\n1. Watch the studio seminar and review transcript notes.\n2. Complete the structured reading guide.\n3. Test comprehension in the module knowledge check.\n4. Share questions in your dedicated AIEA Course Community.\n`,
              sortOrder: 1,
            },
            {
              moduleId: mod1.id,
              programmeId: prog.id,
              title: `1.2 Structured Reading: Systems Thinking & Quality Control`,
              lessonType: "reading",
              durationMinutes: 18,
              content: `### Systems Thinking for Modern AI Practitioners\n\nEvery effective AI initiative is fundamentally a **data, software, and decision-governance system**—never a standalone model in isolation.\n\n#### 1. Input Integrity\nModels amplify the structure and blind spots of their underlying inputs. Establish clear provenance, missingness checks, and schema contracts before evaluating algorithmic performance.\n\n#### 2. Clear Evaluation Baselines\nBefore adopting any neural or statistical approach, establish a simple deterministic baseline (e.g., heuristic rule or historical average). If a complex system does not measurably outperform the baseline on holdout data, simplify.\n\n#### 3. Human Oversight Gates\nIdentify the cost of false positives versus false negatives in your specific domain—whether credit underwriting in Lagos, clinical triage in Nairobi, or enterprise operations in London.`,
              downloadableTitle: `${prog.code} Module 1 Field Checklist.txt`,
              downloadableContent: `AIEA FIELD CHECKLIST (${prog.code})\n====================================\n[ ] Problem framed with clear business/research metric\n[ ] Deterministic baseline documented\n[ ] Data provenance & privacy verified\n[ ] Failure modes & escalation paths mapped\n`,
              sortOrder: 2,
            },
            {
              moduleId: mod2.id,
              programmeId: prog.id,
              title: `2.1 Case Lab: Production Trade-offs & Institutional Architecture`,
              lessonType: "video",
              durationMinutes: 32,
              videoUrl: "studio-case-lab-02",
              content: `### Applied Case Walkthrough\n\nIn this guided case workshop, we dissect how a pan-African financial enterprise transitioned from manual spreadsheet triage to an auditable AI-assisted decision support pipeline.\n\n#### Architectural Decisions Examined\n- Why modular verification steps outperformed monolithic black-box automation.\n- Measuring latency, unit cost per prediction, and accuracy across regional dialects.\n- Establishing transparent audit trails for executive and regulatory review.`,
              transcript:
                "Let us examine the production architecture step by step. Notice first how every prediction carries confidence bounds and source attribution before reaching an analyst screen...",
              downloadableTitle: `${prog.code} Case Study Brief.md`,
              downloadableContent: `# Applied Case Study Brief — ${prog.title}\n\n## Scenario\nA regional institution processes 18,000 multilingual customer requests weekly and requires faster, auditable classification and response drafting.\n\n## Key Questions for Discussion\n1. Which validation metrics matter most during rollout?\n2. Where should mandatory human sign-off remain?\n3. How do we monitor post-deployment drift weekly?\n`,
              sortOrder: 3,
            },
            {
              moduleId: mod2.id,
              programmeId: prog.id,
              title: `2.2 Module Knowledge Assessment`,
              lessonType: "quiz",
              durationMinutes: 15,
              content:
                "Complete this graded assessment to verify your mastery of Modules 1 and 2. You require at least 66% to pass; unlimited retakes are supported while mastering the material.",
              quizData: [
                {
                  question:
                    "What should every production AI initiative establish BEFORE deploying a complex statistical or language model?",
                  options: [
                    "A simple deterministic baseline and explicit evaluation metrics",
                    "A custom hardware cluster regardless of task volume",
                    "Full automation without any human review gates",
                    "Unstructured prompt changes without version tracking",
                  ],
                  correctIndex: 0,
                  explanation:
                    "Establishing a clear deterministic baseline and measurable metrics ensures complexity is justified by real performance gains.",
                },
                {
                  question:
                    "Which factor most frequently undermines AI reliability after initial deployment in real business environments?",
                  options: [
                    "Using standard dark-mode IDE themes",
                    "Distribution shift and lack of ongoing input/output monitoring",
                    "Documenting model limitations transparently",
                    "Conducting cross-validation before launch",
                  ],
                  correctIndex: 1,
                  explanation:
                    "Real-world data distributions evolve over time; continuous monitoring and governance prevent silent performance degradation.",
                },
                {
                  question:
                    "What is AIEA's formal institutional stance regarding completion credentials?",
                  options: [
                    "They automatically confer a state-regulated university PhD",
                    "They verify rigorous curriculum mastery with unique public verification IDs while formal accreditation pathways remain under evaluation",
                    "They expire after 30 days unless renewed",
                    "They are issued anonymously without verification",
                  ],
                  correctIndex: 1,
                  explanation:
                    "AIEA issues transparent, verifiable certificates of completion while explicitly stating that formal accreditation remains under evaluation.",
                },
              ],
              sortOrder: 4,
            },
            {
              moduleId: mod3.id,
              programmeId: prog.id,
              title: `3.1 Applied Capstone Assignment`,
              lessonType: "assignment",
              durationMinutes: 45,
              content:
                "Submit your applied synthesis brief below. An AIEA faculty reviewer or automated rubric evaluates clarity, technical soundness, and practical governance.",
              assignmentPrompt: `Prepare a concise 250–500 word Applied Implementation Brief tailored to ${prog.title}. Specify: (1) the real organizational problem addressed, (2) data & architectural workflow, (3) evaluation metrics & baseline comparison, and (4) human oversight safeguards.`,
              downloadableTitle: `${prog.code} Capstone Rubric.md`,
              downloadableContent: `# Capstone Evaluation Rubric (${prog.code})\n- Problem Clarity & Realism (25%)\n- Technical / Strategic Soundness (35%)\n- Evaluation & Measurable Metrics (20%)\n- Governance & Human Safeguards (20%)\n`,
              sortOrder: 5,
            },
          ])
          .returning();

        lessonsByProgSlug[prog.slug] = insertedLessons;
      }

      // 5. Seed Live Sessions
      await db.insert(liveSessions).values([
        {
          programmeId: progMlDiploma.id,
          instructorId: profKwame.id,
          title: "Live Architecture Clinic: Production RAG & Evaluation Harnesses",
          description:
            "Interactive code walkthrough building grounded enterprise retrieval pipelines with deterministic citation metrics.",
          scheduledAt: "2026-05-21T17:00:00Z",
          durationMinutes: 75,
          meetingRoomCode: "AIEA-ML-301-LIVE1",
          status: "upcoming",
        },
        {
          programmeId: progMlDiploma.id,
          instructorId: profKwame.id,
          title: "Cohort Onboarding & Python Environment Verification",
          description:
            "Orientation seminar introducing lab repositories, grading cadence, and peer study circles.",
          scheduledAt: "2026-05-14T17:00:00Z",
          durationMinutes: 60,
          meetingRoomCode: "AIEA-ML-301-REC0",
          status: "recorded",
        },
        {
          programmeId: progExecStrategy.id,
          instructorId: drAmara.id,
          title: "Executive Roundtable: Calculating AI Unit Economics in Emerging Markets",
          description:
            "Live boardroom case discussion with CFO and CTO perspectives on inference costs, talent, and productivity ROI.",
          scheduledAt: "2026-06-03T16:00:00Z",
          durationMinutes: 90,
          meetingRoomCode: "AIEA-EXEC-402-LIVE1",
          status: "upcoming",
        },
        {
          programmeId: progMlops.id,
          instructorId: engTunde.id,
          title: "Engineering Clinic: Zero-Downtime Model Serving & Drift Telemetry",
          description:
            "Live lab configuring Prometheus latency alerts and automated data schema contracts.",
          scheduledAt: "2026-06-18T18:00:00Z",
          durationMinutes: 75,
          meetingRoomCode: "AIEA-MLOPS-320-LIVE1",
          status: "upcoming",
        },
        {
          programmeId: progGovernance.id,
          instructorId: adminUser.id,
          title: "Policy Seminar: Harmonizing Enterprise Audits with Global AI Frameworks",
          description:
            "Comparative walkthrough of ISO/IEC 42001, NIST AI RMF, and regional compliance playbooks.",
          scheduledAt: "2026-06-10T15:00:00Z",
          durationMinutes: 60,
          meetingRoomCode: "AIEA-GOV-250-LIVE1",
          status: "upcoming",
        },
        {
          programmeId: progFoundations.id,
          instructorId: profKwame.id,
          title: "Monthly Open Foundations Office Hour (Q&A)",
          description:
            "Optional live global Q&A session for self-paced Foundations learners to ask instructors questions directly.",
          scheduledAt: "2026-05-28T16:00:00Z",
          durationMinutes: 45,
          meetingRoomCode: "AIEA-FND-101-QA",
          status: "upcoming",
        },
      ]);

      // 6. Seed Dedicated Communities for ALL 6 Programmes
      const createdCommunities: (typeof communities.$inferSelect)[] = [];
      for (const prog of allProgrammes) {
        const [comm] = await db
          .insert(communities)
          .values({
            programmeId: prog.id,
            slug: prog.slug,
            name: `${prog.code} Cohort Community — ${prog.title}`,
            description: `Private academic and peer collaboration space exclusively for admitted applicants, enrolled learners, and faculty of ${prog.title}.`,
            guidelines:
              "Maintain respectful, constructive academic discourse. Cite evidence, protect confidential workplace data, and help peers reason through concepts rather than posting raw quiz answers.",
          })
          .returning();
        createdCommunities.push(comm);

        const instructorId = prog.instructorId || profKwame.id;

        // Add Instructor & Admin membership to every community
        await db.insert(communityMemberships).values([
          {
            communityId: comm.id,
            userId: instructorId,
            memberRole: "instructor",
          },
          ...(instructorId !== adminUser.id
            ? [
                {
                  communityId: comm.id,
                  userId: adminUser.id,
                  memberRole: "admin",
                },
              ]
            : []),
        ]);

        // Seed welcome announcement + starter discussion in each community
        const [postWelcome] = await db
          .insert(communityPosts)
          .values({
            communityId: comm.id,
            authorId: instructorId,
            category: "announcement",
            title: `Welcome to the ${prog.code} Learning Community`,
            body: `Welcome to our dedicated cohort space for **${prog.title}**. Introduce yourself below—share your current professional focus, your city/country, and what you aim to build or solve during this programme.\n\nAll course announcements, live seminar links, office-hour threads, and study resources are posted directly here.`,
            isPinned: true,
            upvotes: 14,
          })
          .returning();

        await db.insert(communityReplies).values({
          postId: postWelcome.id,
          authorId: adminUser.id,
          body: "Academic Support Team reminder: if you need timetable guidance, accessibility accommodations, or invoice documentation, please use the internal Support & Messaging tab in your dashboard so our team can assist promptly.",
        });
      }

      // Enrich community #1 (Foundations) and #3 (Applied ML Diploma) with student memberships & active threads
      const commFoundations = createdCommunities[0];
      const commMlDiploma = createdCommunities[2];
      const commExec = createdCommunities[3];

      await db.insert(communityMemberships).values([
        { communityId: commFoundations.id, userId: studentZainab.id, memberRole: "student" },
        { communityId: commFoundations.id, userId: studentChidi.id, memberRole: "student" },
        { communityId: commMlDiploma.id, userId: studentZainab.id, memberRole: "student" },
        { communityId: commMlDiploma.id, userId: studentChidi.id, memberRole: "applicant" },
        { communityId: commExec.id, userId: studentThandiwe.id, memberRole: "student" },
      ]);

      const [zainabPost] = await db
        .insert(communityPosts)
        .values({
          communityId: commMlDiploma.id,
          authorId: studentZainab.id,
          category: "question",
          title: "Calibration trade-offs on imbalanced credit default datasets",
          body: "In Module 1 we discussed precision-recall curves vs. Brier score calibration. For micro-lending risk scoring across West African SMEs where defaults are under 4%, which calibration strategy worked best for peers in practice—isotonic regression or Platt scaling?",
          upvotes: 9,
        })
        .returning();

      await db.insert(communityReplies).values([
        {
          postId: zainabPost.id,
          authorId: profKwame.id,
          body: "Excellent question, Zainab. When positive event rates sit below 5% and sample counts per segment are moderate (<5,000 rows), Platt scaling (sigmoid calibration) tends to generalize more smoothly without overfitting calibration bins. Always evaluate calibration per regional cohort slice in your validation fold!",
        },
        {
          postId: zainabPost.id,
          authorId: studentChidi.id,
          body: "Agreed—we saw isotonic regression create step artifacts on smaller fintech slices in Lagos. Platt scaling plus threshold tuning by expected loss worked much more cleanly.",
        },
      ]);

      await db.insert(communityPosts).values({
        communityId: commMlDiploma.id,
        authorId: profKwame.id,
        category: "resource",
        title: "Reference Sheet: Evaluation Metrics for Retrieval & Classification",
        body: "I have compiled an internal quick-reference sheet summarizing Precision@K, MRR, Faithfulness, and Calibration Error with worked examples for this week's live clinic.",
        resourceLabel: "AIEA-301 Evaluation Reference Guide",
        resourceUrl: "/resources",
        upvotes: 18,
      });

      // 7. Seed Applications, Enrollments, Progress, Assignments, Payments & Certificates
      await db.insert(applications).values([
        {
          referenceCode: "AIEA-APP-2026-1041",
          userId: studentZainab.id,
          programmeId: progMlDiploma.id,
          applicantName: studentZainab.name,
          applicantEmail: studentZainab.email,
          country: "Senegal",
          currentRole: "Senior Quantitative Risk Analyst",
          motivation:
            "Advancing from classical credit scorecards to production machine learning and LLM document extraction for institutional risk teams.",
          preferredMode: "Instructor-Led",
          status: "enrolled",
        },
        {
          referenceCode: "AIEA-APP-2026-1042",
          userId: studentChidi.id,
          programmeId: progMlDiploma.id,
          applicantName: studentChidi.name,
          applicantEmail: studentChidi.email,
          country: "Nigeria",
          currentRole: "Backend Software Engineer",
          motivation:
            "Building grounded retrieval systems and production ML services for healthcare logistics.",
          preferredMode: "Instructor-Led",
          status: "admitted",
        },
        {
          referenceCode: "AIEA-APP-2026-1043",
          userId: studentThandiwe.id,
          programmeId: progExecStrategy.id,
          applicantName: studentThandiwe.name,
          applicantEmail: studentThandiwe.email,
          country: "South Africa",
          currentRole: "Head of Digital Product",
          motivation:
            "Structuring our 2026–2027 enterprise AI governance and product investment roadmap.",
          preferredMode: "Instructor-Led",
          status: "enrolled",
        },
      ]);

      await db.insert(enrollments).values([
        {
          userId: studentZainab.id,
          programmeId: progFoundations.id,
          status: "completed",
          progressPercent: 100,
          completedAt: new Date("2026-04-12T14:30:00Z"),
        },
        {
          userId: studentZainab.id,
          programmeId: progMlDiploma.id,
          status: "active",
          progressPercent: 40,
        },
        {
          userId: studentChidi.id,
          programmeId: progFoundations.id,
          status: "active",
          progressPercent: 60,
        },
        {
          userId: studentThandiwe.id,
          programmeId: progExecStrategy.id,
          status: "active",
          progressPercent: 40,
        },
      ]);

      // Complete all 5 lessons for Zainab in Foundations (100%) + 2 lessons in Applied ML Diploma (40%)
      const foundationLessons = lessonsByProgSlug[progFoundations.slug] || [];
      for (const l of foundationLessons) {
        await db.insert(lessonProgress).values({
          userId: studentZainab.id,
          lessonId: l.id,
          programmeId: progFoundations.id,
          completed: true,
          quizScore: l.lessonType === "quiz" ? 100 : null,
        });
      }

      const diplomaLessons = lessonsByProgSlug[progMlDiploma.slug] || [];
      if (diplomaLessons.length >= 2) {
        await db.insert(lessonProgress).values([
          {
            userId: studentZainab.id,
            lessonId: diplomaLessons[0].id,
            programmeId: progMlDiploma.id,
            completed: true,
          },
          {
            userId: studentZainab.id,
            lessonId: diplomaLessons[1].id,
            programmeId: progMlDiploma.id,
            completed: true,
          },
        ]);
      }

      // Seed assignment submissions (one graded, one pending review for Instructor Portal!)
      const foundationAssignment = foundationLessons.find((l) => l.lessonType === "assignment");
      const diplomaAssignment = diplomaLessons.find((l) => l.lessonType === "assignment");

      if (foundationAssignment) {
        await db.insert(assignmentSubmissions).values({
          userId: studentZainab.id,
          lessonId: foundationAssignment.id,
          programmeId: progFoundations.id,
          submissionText:
            "Applied Implementation Brief: Automated SME Financial Document Triage. Baseline: 42 minutes manual analyst review per dossier. Architecture: deterministic OCR extraction + human verification checklist for all ratios above risk threshold. Safeguards: PII masking and weekly audit sampling.",
          artifactUrl: "internal://portfolio/zainab-sme-triage-brief",
          status: "graded",
          score: 96,
          feedback:
            "Exemplary synthesis, Zainab. Your separation of deterministic numerical checks from generative summarization demonstrates clear systems discipline.",
          gradedBy: profKwame.id,
          gradedAt: new Date("2026-04-11T16:00:00Z"),
        });
      }

      if (diplomaAssignment) {
        await db.insert(assignmentSubmissions).values({
          userId: studentZainab.id,
          lessonId: diplomaAssignment.id,
          programmeId: progMlDiploma.id,
          submissionText:
            "Draft Architecture Note: Grounded Bilingual Regulatory Assistant (French/English) using hybrid BM25 + dense vector retrieval, strict source citation verification, and fallback deferral when confidence falls below 0.72.",
          artifactUrl: "internal://repo/aiea-301-capstone-draft",
          status: "submitted",
        });
      }

      // Seed Payments
      await db.insert(payments).values([
        {
          userId: studentZainab.id,
          programmeId: progFoundations.id,
          transactionRef: "AIEA-TXN-2026-8801",
          amountUsd: 0,
          currency: "USD",
          paymentMethod: "Free Access",
          status: "completed",
        },
        {
          userId: studentZainab.id,
          programmeId: progMlDiploma.id,
          transactionRef: "AIEA-TXN-2026-8842",
          amountUsd: 1250,
          currency: "USD",
          paymentMethod: "Card",
          status: "completed",
        },
        {
          userId: studentThandiwe.id,
          programmeId: progExecStrategy.id,
          transactionRef: "AIEA-TXN-2026-8910",
          amountUsd: 1650,
          currency: "USD",
          paymentMethod: "Corporate Invoice",
          status: "completed",
        },
      ]);

      // Seed Verifiable Certificates
      await db.insert(certificates).values([
        {
          verificationCode: "AIEA-2026-FND-8492",
          userId: studentZainab.id,
          programmeId: progFoundations.id,
          recipientName: studentZainab.name,
          programmeTitle: progFoundations.title,
          distinction: "Completed with Distinction (96%)",
          instructorName: profKwame.name,
          status: "valid",
          issuedAt: new Date("2026-04-12T14:35:00Z"),
        },
      ]);

      // Seed Centralized Support Messages (Admin Inbox)
      await db.insert(supportMessages).values([
        {
          ticketCode: "AIEA-MSG-4012",
          userId: studentZainab.id,
          senderName: studentZainab.name,
          senderEmail: studentZainab.email,
          source: "student_support",
          subject: "VAT Invoice Request for Employer Reimbursement",
          message:
            "Hello AIEA Student Desk, could you provide an official institutional receipt showing my AIEA-301 enrolment for our finance department?",
          status: "resolved",
          adminReply:
            "Dear Zainab, your official institutional payment confirmation (Ref: AIEA-TXN-2026-8842) has been verified and attached to your billing record inside your dashboard.",
          repliedBy: adminUser.id,
          repliedAt: new Date("2026-04-20T10:15:00Z"),
        },
        {
          ticketCode: "AIEA-MSG-4018",
          senderName: "Samuel Boateng",
          senderEmail: "enterprise.lead@example-org.africa",
          source: "corporate_training",
          subject: "Private 45-Person Executive & Engineering AI Cohort (Accra / Remote)",
          message:
            "We are looking to train 30 data analysts and 15 senior managers across our Ghana and Kenya offices starting Q3 2026. Please share a tailored cohort proposal.",
          status: "new",
        },
        {
          ticketCode: "AIEA-MSG-4021",
          senderName: "Dr. Fatoumata Touré",
          senderEmail: "academic.dean@westafrica-tech.edu",
          source: "partnership",
          subject: "University Faculty Exchange & Co-Branded AI Governance Workshops",
          message:
            "Our engineering faculty would like to explore an institutional partnership to integrate AIEA-104 Responsible AI into our postgraduate orientation.",
          status: "in_progress",
        },
      ]);

      // Seed Notifications
      await db.insert(notifications).values([
        {
          userId: studentZainab.id,
          title: "Certificate Issued: AIEA-2026-FND-8492",
          body: "Congratulations! Your verifiable AIEA Certificate for Foundations of Artificial Intelligence & Modern Workflows is ready to download and share.",
          linkUrl: "/verify/AIEA-2026-FND-8492",
          isRead: false,
        },
        {
          userId: studentZainab.id,
          title: "Upcoming Live Clinic — AIEA-301",
          body: "Prof. Kwame Mensah hosts Live Architecture Clinic: Production RAG & Evaluation Harnesses on May 21 at 17:00 UTC.",
          linkUrl: `/learn/${progMlDiploma.slug}`,
          isRead: false,
        },
      ]);

      // Seed CMS Content (FAQs & Resources)
      await db.insert(cmsContent).values([
        {
          key: "faq-accreditation",
          title: "Are AIEA programmes formally accredited?",
          category: "faq",
          content:
            "AIEA provides transparent, industry-aligned Certificates of Completion and Applied Diplomas backed by verifiable public credential IDs. Formal institutional accreditation pathways remain under active evaluation; AIEA does not claim formal state university accreditation at this stage.",
          metadata: { section: "Certification & Credentials" },
        },
        {
          key: "faq-learning-modes",
          title: "What is the difference between Self-Paced and Instructor-Led courses?",
          category: "faq",
          content:
            "Self-paced courses (including our free introductory programmes) open immediately upon registration so you can progress on your own schedule. Instructor-led and Hybrid cohorts run on structured start dates with weekly live seminars, interactive Q&A, faculty-graded assignments, and cohort discussions.",
          metadata: { section: "Learning System" },
        },
        {
          key: "faq-communities",
          title: "How do course communities work?",
          category: "faq",
          content:
            "Every AIEA programme has a dedicated private Student Community. Immediately upon submitting an application or enrolling, you are automatically granted access to that specific programme's community to engage in discussions, ask instructors questions, receive announcements, and share resources.",
          metadata: { section: "Student Communities" },
        },
        {
          key: "faq-payments",
          title: "Which payment options and currencies are supported?",
          category: "faq",
          content:
            "Free introductory courses require zero payment. Paid professional and executive programmes accept international cards and corporate/institutional invoices. Pricing can be previewed in USD, GBP, EUR, NGN, KES, and ZAR, with automated confirmation upon completion.",
          metadata: { section: "Admissions & Fees" },
        },
        {
          key: "faq-support",
          title: "How do I reach Admissions or Student Support?",
          category: "faq",
          content:
            "All institutional communication operates securely inside the AIEA website via our Contact Desk, Admissions forms, Portal Messaging, and AI Assistant escalation. Every message routes directly to our Admin & Academic Support Team—protecting learner privacy and ensuring tracked responses.",
          metadata: { section: "Support & Communication" },
        },
        {
          key: "resource-ai-readiness-guide",
          title: "2026 African & Global Enterprise AI Readiness Playbook",
          category: "resource",
          content:
            "A 14-section executive briefing examining data infrastructure, build-vs-buy economics, multilingual evaluation, and human-in-the-loop controls across banking, telecoms, healthcare, and public administration.",
          metadata: {
            type: "Executive Brief",
            readingTime: "18 min read",
            faculty: "AI Strategy & Leadership",
          },
        },
        {
          key: "resource-ml-evaluation-handbook",
          title: "Applied Machine Learning & RAG Evaluation Handbook",
          category: "resource",
          content:
            "Technical field guide covering cross-validation hygiene, leakage checks, grounded citation metrics, and production monitoring checklists used inside AIEA-301.",
          metadata: {
            type: "Technical Guide",
            readingTime: "25 min read",
            faculty: "Applied ML & Engineering",
          },
        },
        {
          key: "resource-governance-audit-template",
          title: "Institutional AI Acceptable Use & Model Risk Screening Template",
          category: "resource",
          content:
            "Ready-to-adapt organizational policy template and 20-point vendor due diligence rubric aligned with international standards.",
          metadata: {
            type: "Policy Template",
            readingTime: "12 min read",
            faculty: "Responsible AI & Governance",
          },
        },
      ]);

      // Seed Initial Analytics Events
      await db.insert(analyticsEvents).values([
        { eventType: "page_view", path: "/", meta: { country: "Nigeria" } },
        { eventType: "page_view", path: "/programmes", meta: { country: "Kenya" } },
        { eventType: "programme_view", path: "/programmes/applied-ml-llm-diploma", meta: { programme: "AIEA-301" } },
        { eventType: "enrolment", path: "/programmes/ai-foundations-free", meta: { programme: "AIEA-101" } },
      ]);

      await ensurePlatformContent();

      globalForSeed.__aieaSeeded = true;
    } finally {
      globalForSeed.__aieaSeedPromise = null;
    }
  })();

  await globalForSeed.__aieaSeedPromise;
}
