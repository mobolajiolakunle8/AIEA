import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  customType,
} from "drizzle-orm/pg-core";

export interface SyllabusWeek {
  week: string;
  title: string;
  topics: string[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

/** Teaching faculty profile: name, academic title and listed qualifications. Assigned to programmes by administrators. */
export const tutors = pgTable("tutors", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  title: text("title").notNull(),
  qualifications: jsonb("qualifications").$type<string[]>().notNull().default([]),
  bio: text("bio"),
  email: text("email"),
  country: text("country"),
  avatarUrl: text("avatar_url"),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("student"), // 'student' | 'instructor' | 'admin'
  country: text("country").default("Nigeria"),
  title: text("title"),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  preferredLang: text("preferred_lang").notNull().default("en"),
  preferredCurrency: text("preferred_currency").notNull().default("USD"),
  emailVerified: boolean("email_verified").notNull().default(false),
  sessionVersion: integer("session_version").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const faculties = pgTable("faculties", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  deanName: text("dean_name").notNull(),
  deanTitle: text("dean_title").notNull(),
  description: text("description").notNull(),
  mission: text("mission").notNull(),
  imageUrl: text("image_url").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const programmes = pgTable("programmes", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  facultyId: integer("faculty_id")
    .references(() => faculties.id, { onDelete: "cascade" })
    .notNull(),
  instructorId: integer("instructor_id").references(() => users.id, {
    onDelete: "set null",
  }),
  tutorId: integer("tutor_id").references(() => tutors.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull(),
  code: text("code").notNull(),
  level: text("level").notNull(),
  deliveryMode: text("delivery_mode").notNull(),
  durationWeeks: integer("duration_weeks").notNull(),
  weeklyHours: text("weekly_hours").notNull(),
  priceUsd: integer("price_usd").notNull().default(0),
  isFree: boolean("is_free").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  published: boolean("published").notNull().default(true),
  nextCohortDate: text("next_cohort_date").notNull(),
  imageUrl: text("image_url").notNull(),
  overview: text("overview").notNull(),
  outcomes: jsonb("outcomes").$type<string[]>().notNull(),
  prerequisites: text("prerequisites").notNull(),
  syllabusSummary: jsonb("syllabus_summary").$type<SyllabusWeek[]>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const modules = pgTable("modules", {
  id: serial("id").primaryKey(),
  programmeId: integer("programme_id")
    .references(() => programmes.id, { onDelete: "cascade" })
    .notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const lessons = pgTable("lessons", {
  id: serial("id").primaryKey(),
  moduleId: integer("module_id")
    .references(() => modules.id, { onDelete: "cascade" })
    .notNull(),
  programmeId: integer("programme_id")
    .references(() => programmes.id, { onDelete: "cascade" })
    .notNull(),
  title: text("title").notNull(),
  lessonType: text("lesson_type").notNull(), // 'video' | 'reading' | 'quiz' | 'assignment'
  durationMinutes: integer("duration_minutes").notNull().default(20),
  videoUrl: text("video_url"),
  muxPlaybackId: text("mux_playback_id"),
  content: text("content").notNull(),
  transcript: text("transcript"),
  quizData: jsonb("quiz_data").$type<QuizQuestion[]>(),
  assignmentPrompt: text("assignment_prompt"),
  downloadableTitle: text("downloadable_title"),
  downloadableContent: text("downloadable_content"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const liveSessions = pgTable("live_sessions", {
  id: serial("id").primaryKey(),
  programmeId: integer("programme_id")
    .references(() => programmes.id, { onDelete: "cascade" })
    .notNull(),
  instructorId: integer("instructor_id").references(() => users.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  scheduledAt: text("scheduled_at").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(60),
  meetingRoomCode: text("meeting_room_code").notNull(),
  status: text("status").notNull().default("upcoming"),
  reminderSentAt: timestamp("reminder_sent_at"),
});

export const applications = pgTable("applications", {
  id: serial("id").primaryKey(),
  referenceCode: text("reference_code").notNull().unique(),
  userId: integer("user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  programmeId: integer("programme_id")
    .references(() => programmes.id, { onDelete: "cascade" })
    .notNull(),
  applicantName: text("applicant_name").notNull(),
  applicantEmail: text("applicant_email").notNull(),
  country: text("country").notNull(),
  currentRole: text("current_role").notNull(),
  motivation: text("motivation").notNull(),
  preferredMode: text("preferred_mode").notNull(),
  status: text("status").notNull().default("admitted"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const enrollments = pgTable(
  "enrollments",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    programmeId: integer("programme_id")
      .references(() => programmes.id, { onDelete: "cascade" })
      .notNull(),
    status: text("status").notNull().default("active"),
    progressPercent: integer("progress_percent").notNull().default(0),
    enrolledAt: timestamp("enrolled_at").defaultNow().notNull(),
    completedAt: timestamp("completed_at"),
  },
  (t) => [uniqueIndex("enrollments_user_prog_idx").on(t.userId, t.programmeId)]
);

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    lessonId: integer("lesson_id")
      .references(() => lessons.id, { onDelete: "cascade" })
      .notNull(),
    programmeId: integer("programme_id")
      .references(() => programmes.id, { onDelete: "cascade" })
      .notNull(),
    completed: boolean("completed").notNull().default(true),
    quizScore: integer("quiz_score"),
    completedAt: timestamp("completed_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("lesson_progress_user_lesson_idx").on(t.userId, t.lessonId)]
);

export const assignmentSubmissions = pgTable("assignment_submissions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  lessonId: integer("lesson_id")
    .references(() => lessons.id, { onDelete: "cascade" })
    .notNull(),
  programmeId: integer("programme_id")
    .references(() => programmes.id, { onDelete: "cascade" })
    .notNull(),
  submissionText: text("submission_text").notNull(),
  artifactUrl: text("artifact_url"),
  status: text("status").notNull().default("submitted"),
  score: integer("score"),
  feedback: text("feedback"),
  gradedBy: integer("graded_by").references(() => users.id, {
    onDelete: "set null",
  }),
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
  gradedAt: timestamp("graded_at"),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  programmeId: integer("programme_id")
    .references(() => programmes.id, { onDelete: "cascade" })
    .notNull(),
  transactionRef: text("transaction_ref").notNull().unique(),
  amountUsd: integer("amount_usd").notNull(),
  currency: text("currency").notNull().default("USD"),
  paymentMethod: text("payment_method").notNull(),
  status: text("status").notNull().default("completed"),
  paidAt: timestamp("paid_at").defaultNow().notNull(),
});

export const communities = pgTable("communities", {
  id: serial("id").primaryKey(),
  programmeId: integer("programme_id")
    .references(() => programmes.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  guidelines: text("guidelines").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const communityMemberships = pgTable(
  "community_memberships",
  {
    id: serial("id").primaryKey(),
    communityId: integer("community_id")
      .references(() => communities.id, { onDelete: "cascade" })
      .notNull(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    memberRole: text("member_role").notNull().default("applicant"),
    joinedAt: timestamp("joined_at").defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("community_memberships_unique_idx").on(t.communityId, t.userId),
  ]
);

export const communityPosts = pgTable("community_posts", {
  id: serial("id").primaryKey(),
  communityId: integer("community_id")
    .references(() => communities.id, { onDelete: "cascade" })
    .notNull(),
  authorId: integer("author_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  category: text("category").notNull().default("discussion"),
  title: text("title").notNull(),
  body: text("body").notNull(),
  resourceLabel: text("resource_label"),
  resourceUrl: text("resource_url"),
  isPinned: boolean("is_pinned").notNull().default(false),
  upvotes: integer("upvotes").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const communityReplies = pgTable("community_replies", {
  id: serial("id").primaryKey(),
  postId: integer("post_id")
    .references(() => communityPosts.id, { onDelete: "cascade" })
    .notNull(),
  authorId: integer("author_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const certificates = pgTable("certificates", {
  id: serial("id").primaryKey(),
  verificationCode: text("verification_code").notNull().unique(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  programmeId: integer("programme_id")
    .references(() => programmes.id, { onDelete: "cascade" })
    .notNull(),
  recipientName: text("recipient_name").notNull(),
  programmeTitle: text("programme_title").notNull(),
  distinction: text("distinction").notNull().default("Completed with Distinction"),
  instructorName: text("instructor_name").notNull(),
  status: text("status").notNull().default("valid"),
  issuedAt: timestamp("issued_at").defaultNow().notNull(),
});

export const supportMessages = pgTable("support_messages", {
  id: serial("id").primaryKey(),
  ticketCode: text("ticket_code").notNull().unique(),
  userId: integer("user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  senderName: text("sender_name").notNull(),
  senderEmail: text("sender_email").notNull(),
  source: text("source").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status").notNull().default("new"),
  adminReply: text("admin_reply"),
  repliedBy: integer("replied_by").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  repliedAt: timestamp("replied_at"),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  linkUrl: text("link_url"),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const cmsContent = pgTable("cms_content", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  content: text("content").notNull(),
  metadata: jsonb("metadata").$type<Record<string, string>>(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const analyticsEvents = pgTable("analytics_events", {
  id: serial("id").primaryKey(),
  eventType: text("event_type").notNull(),
  path: text("path").notNull(),
  userId: integer("user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  meta: jsonb("meta").$type<Record<string, string | number>>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const emailVerifications = pgTable("email_verifications", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  purpose: text("purpose").notNull().default("register"), // 'register' | 'admissions' | 'reset'
  codeHash: text("code_hash").notNull(),
  verifiedToken: text("verified_token"),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: timestamp("expires_at").notNull(),
  verifiedAt: timestamp("verified_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const quizAttempts = pgTable("quiz_attempts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  lessonId: integer("lesson_id")
    .references(() => lessons.id, { onDelete: "cascade" })
    .notNull(),
  programmeId: integer("programme_id")
    .references(() => programmes.id, { onDelete: "cascade" })
    .notNull(),
  score: integer("score").notNull(),
  passed: boolean("passed").notNull().default(false),
  answersJson: jsonb("answers_json").$type<number[]>().notNull(),
  attemptedAt: timestamp("attempted_at").defaultNow().notNull(),
});

export const liveAttendance = pgTable(
  "live_attendance",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    sessionId: integer("session_id")
      .references(() => liveSessions.id, { onDelete: "cascade" })
      .notNull(),
    programmeId: integer("programme_id")
      .references(() => programmes.id, { onDelete: "cascade" })
      .notNull(),
    status: text("status").notNull().default("attended"),
    joinedAt: timestamp("joined_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("live_attendance_user_session_idx").on(t.userId, t.sessionId)]
);

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  actorId: integer("actor_id").references(() => users.id, { onDelete: "set null" }),
  actorEmail: text("actor_email"),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id"),
  details: jsonb("details").$type<Record<string, string | number | boolean | null>>(),
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const emailOutbox = pgTable("email_outbox", {
  id: serial("id").primaryKey(),
  toEmail: text("to_email").notNull(),
  subject: text("subject").notNull(),
  bodyText: text("body_text").notNull(),
  provider: text("provider").notNull().default("sandbox"),
  status: text("status").notNull().default("sent"),
  error: text("error"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const lessonFiles = pgTable("lesson_files", {
  id: serial("id").primaryKey(),
  programmeId: integer("programme_id")
    .references(() => programmes.id, { onDelete: "cascade" })
    .notNull(),
  lessonId: integer("lesson_id").references(() => lessons.id, { onDelete: "cascade" }),
  uploadedBy: integer("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  kind: text("kind").notNull().default("material"), // 'material' | 'submission'
  fileName: text("file_name").notNull(),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  storageKey: text("storage_key"),
  content: bytea("content"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const lessonNotes = pgTable(
  "lesson_notes",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    lessonId: integer("lesson_id")
      .references(() => lessons.id, { onDelete: "cascade" })
      .notNull(),
    body: text("body").notNull().default(""),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("lesson_notes_user_lesson_idx").on(t.userId, t.lessonId)]
);

export const organizations = pgTable("organizations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  ownerUserId: integer("owner_user_id").references(() => users.id, { onDelete: "set null" }),
  contactEmail: text("contact_email").notNull(),
  country: text("country"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const seatVouchers = pgTable("seat_vouchers", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  orgId: integer("org_id")
    .references(() => organizations.id, { onDelete: "cascade" })
    .notNull(),
  programmeId: integer("programme_id")
    .references(() => programmes.id, { onDelete: "cascade" })
    .notNull(),
  seatsTotal: integer("seats_total").notNull(),
  seatsUsed: integer("seats_used").notNull().default(0),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orgMembers = pgTable(
  "org_members",
  {
    id: serial("id").primaryKey(),
    orgId: integer("org_id")
      .references(() => organizations.id, { onDelete: "cascade" })
      .notNull(),
    voucherId: integer("voucher_id").references(() => seatVouchers.id, { onDelete: "set null" }),
    email: text("email").notNull(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    status: text("status").notNull().default("invited"), // 'invited' | 'active'
    invitedAt: timestamp("invited_at").defaultNow().notNull(),
    joinedAt: timestamp("joined_at"),
  },
  (t) => [uniqueIndex("org_members_org_email_idx").on(t.orgId, t.email)]
);

/** Certificate template: a single 'default' row whose fields drive the A4 certificate. Editable by administrators. */
export const certificateTemplates = pgTable("certificate_templates", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  fields: jsonb("fields").$type<Record<string, string>>().notNull(),
  updatedBy: integer("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Every editable string on the public website, managed from the admin dashboard. */
export const siteContent = pgTable("site_content", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  section: text("section").notNull(),
  label: text("label").notNull(),
  value: text("value").notNull(),
  fieldType: text("field_type").notNull().default("text"), // 'text' | 'textarea'
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const knowledgeChunks = pgTable("knowledge_chunks", {
  id: serial("id").primaryKey(),
  sourceType: text("source_type").notNull(),
  sourceRef: text("source_ref").notNull().unique(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  linkUrl: text("link_url"),
  keywords: jsonb("keywords").$type<string[]>().notNull(),
  embedding: jsonb("embedding").$type<number[]>(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
