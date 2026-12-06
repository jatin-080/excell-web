/**
 * Typed Supabase PostgreSQL schema definitions matching:
 *   - supabase/migrations/202612010001_initial_taxonomy_schema.sql
 *   - supabase/migrations/001_quiz_schema.sql
 *   - supabase/migrations/002_add_question_media.sql
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "student" | "contributor" | "moderator" | "admin";

export type InstitutionKind =
  | "open_curriculum"
  | "autonomous_institute"
  | "technical_university"
  | "polytechnic"
  | "regional_board";

export type SubjectLevel = "foundation" | "intermediate" | "advanced";

export type ApprovalStatus =
  | "draft"
  | "pending_review"
  | "approved"
  | "rejected"
  | "archived";

export type PyqExamType =
  | "quiz_practice"
  | "mid_term_practice"
  | "end_term_practice"
  | "lab_assessment";

export type StorageProvider = "supabase" | "r2" | "inline_preview";

export type BookmarkResourceKind = "pyq" | "note";

export type QuizDbSubject =
  | "Basic Circuits"
  | "Digital Logic & Systems"
  | "Engineering Math"
  | "C Programming";

export type QuizDbLevel = "Foundation" | "Intermediate" | "Advanced";

export type QuizDbQuestionType = "MCQ" | "MSQ" | "NAT";

export type InstitutionRow = {
  id: string;
  slug: string;
  name: string;
  short_code: string;
  institution_type: InstitutionKind;
  region_state: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type StreamRow = {
  id: string;
  slug: string;
  name: string;
  icon_code: string;
  description: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ProfileRow = {
  id: string;
  display_name: string | null;
  role: UserRole;
  institution_id: string | null;
  preferred_stream_id: string | null;
  created_at: string;
  updated_at: string;
};

export type SubjectRow = {
  id: string;
  stream_id: string;
  institution_id: string | null;
  slug: string;
  code: string;
  name: string;
  semester: number;
  level: SubjectLevel;
  credits: number;
  overview: string;
  syllabus_topics: string[];
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type TopicRow = {
  id: string;
  subject_id: string;
  slug: string;
  unit_label: string;
  title: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type PyqPaperRow = {
  id: string;
  subject_id: string;
  institution_id: string | null;
  uploaded_by: string;
  title: string;
  academic_year: number;
  term_label: string;
  exam_type: PyqExamType;
  duration_minutes: number;
  max_marks: number;
  topics_covered: string[];
  originality_statement: string;
  storage_provider: StorageProvider;
  storage_bucket: string | null;
  storage_key: string | null;
  file_size_bytes: number | null;
  mime_type: string | null;
  approval_status: ApprovalStatus;
  is_published: boolean;
  reviewed_by: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type StudyNoteRow = {
  id: string;
  subject_id: string;
  topic_id: string | null;
  institution_id: string | null;
  author_id: string;
  unit_label: string;
  title: string;
  summary: string;
  read_time_minutes: number;
  key_formulas: string[];
  markdown_body: string | null;
  storage_provider: StorageProvider;
  storage_bucket: string | null;
  storage_key: string | null;
  file_size_bytes: number | null;
  mime_type: string | null;
  approval_status: ApprovalStatus;
  is_published: boolean;
  reviewed_by: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type ResourceBookmarkRow = {
  id: string;
  user_id: string;
  resource_kind: BookmarkResourceKind;
  pyq_id: string | null;
  note_id: string | null;
  created_at: string;
};

export type QuizQuestionRow = {
  id: string;
  subject: QuizDbSubject;
  topic: string;
  level: QuizDbLevel;
  exam_type: string;
  question_type: QuizDbQuestionType;
  prompt: string;
  options: Json;
  correct_answer: Json;
  explanation: string;
  marks: number;
  negative_marks: number;
  image_url: string | null;
  image_alt: string | null;
  is_active: boolean;
  created_at: string;
};

export type QuizQuestionCatalogRow = {
  id: string;
  subject: QuizDbSubject;
  topic: string;
  level: QuizDbLevel;
  exam_type: string;
  question_type: QuizDbQuestionType;
  prompt: string;
  options: Json;
  marks: number;
  negative_marks: number;
  image_url: string | null;
  image_alt: string | null;
};

export type QuizAttemptRow = {
  id: string;
  user_id: string;
  question_ids: string[];
  question_count: number;
  started_at: string;
  submitted_at: string | null;
  duration_seconds: number | null;
  max_marks: number;
  score: number | null;
  correct_count: number | null;
  incorrect_count: number | null;
  unanswered_count: number | null;
};

export type QuizAttemptAnswerRow = {
  attempt_id: string;
  question_id: string;
  selected_answer: Json | null;
  answered_at: string;
  subject: string;
  topic: string;
  level: string;
  max_marks: number;
  is_correct: boolean | null;
  score_awarded: number | null;
  correct_answer: Json | null;
  explanation: string | null;
};

export type QuizTopicAnalyticsRow = {
  user_id: string;
  subject: string;
  topic: string;
  total_questions: number;
  answered_questions: number;
  correct_questions: number;
  incorrect_questions: number;
  skipped_questions: number;
  score_earned: number;
  marks_available: number;
  accuracy_pct: number | null;
  score_pct: number | null;
};

export type UserStudyStateRow = {
  user_id: string;
  bookmarked_ids: string[];
  mistake_ids: string[];
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      institutions: {
        Row: InstitutionRow;
        Insert: Omit<InstitutionRow, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<Omit<InstitutionRow, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      streams: {
        Row: StreamRow;
        Insert: Omit<StreamRow, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<Omit<StreamRow, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      profiles: {
        Row: ProfileRow;
        Insert: Omit<ProfileRow, "created_at" | "updated_at">;
        Update: Partial<Omit<ProfileRow, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      subjects: {
        Row: SubjectRow;
        Insert: Omit<SubjectRow, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<Omit<SubjectRow, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      topics: {
        Row: TopicRow;
        Insert: Omit<TopicRow, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<Omit<TopicRow, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      pyq_papers: {
        Row: PyqPaperRow;
        Insert: Omit<
          PyqPaperRow,
          | "id"
          | "created_at"
          | "updated_at"
          | "approval_status"
          | "is_published"
          | "reviewed_by"
          | "reviewed_at"
          | "rejection_reason"
        > & {
          id?: string;
          approval_status?: "draft" | "pending_review";
          is_published?: false;
        };
        Update: Partial<Omit<PyqPaperRow, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      study_notes: {
        Row: StudyNoteRow;
        Insert: Omit<
          StudyNoteRow,
          | "id"
          | "created_at"
          | "updated_at"
          | "approval_status"
          | "is_published"
          | "reviewed_by"
          | "reviewed_at"
          | "rejection_reason"
        > & {
          id?: string;
          approval_status?: "draft" | "pending_review";
          is_published?: false;
        };
        Update: Partial<Omit<StudyNoteRow, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      resource_bookmarks: {
        Row: ResourceBookmarkRow;
        Insert: Omit<ResourceBookmarkRow, "id" | "created_at"> & { id?: string };
        Update: Record<string, never>;
        Relationships: [];
      };
      quiz_questions: {
        Row: QuizQuestionRow;
        Insert: Omit<
          QuizQuestionRow,
          "created_at" | "is_active" | "negative_marks" | "image_url" | "image_alt"
        > & {
          is_active?: boolean;
          negative_marks?: number;
          image_url?: string | null;
          image_alt?: string | null;
        };
        Update: Pick<QuizQuestionRow, "is_active">;
        Relationships: [];
      };
      quiz_attempts: {
        Row: QuizAttemptRow;
        Insert: {
          id?: string;
          question_ids: string[];
          user_id?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      quiz_attempt_answers: {
        Row: QuizAttemptAnswerRow;
        Insert: {
          attempt_id: string;
          question_id: string;
          selected_answer?: Json | null;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      user_study_state: {
        Row: UserStudyStateRow;
        Insert: {
          user_id?: string;
          bookmarked_ids?: string[];
          mistake_ids?: string[];
          updated_at?: string;
        };
        Update: {
          bookmarked_ids?: string[];
          mistake_ids?: string[];
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      quiz_question_catalog: {
        Row: QuizQuestionCatalogRow;
        Relationships: [];
      };
      quiz_topic_analytics: {
        Row: QuizTopicAnalyticsRow;
        Relationships: [];
      };
    };
    Functions: {
      apply_study_changes: { Args: { p_changes: Json }; Returns: UserStudyStateRow };
      submit_quiz_attempt: {
        Args: {
          p_attempt_id: string;
          p_answers?: Record<string, Json>;
        };
        Returns: QuizAttemptRow;
      };
    };
  };
};

export type PublicTableName = keyof Database["public"]["Tables"];
export type TableRow<T extends PublicTableName> =
  Database["public"]["Tables"][T]["Row"];
export type TableInsert<T extends PublicTableName> =
  Database["public"]["Tables"][T]["Insert"];
export type TableUpdate<T extends PublicTableName> =
  Database["public"]["Tables"][T]["Update"];
