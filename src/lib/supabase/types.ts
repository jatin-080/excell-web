/**
 * Typed Supabase PostgreSQL schema definitions matching:
 *   supabase/migrations/202612010001_initial_taxonomy_schema.sql
 */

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

export interface InstitutionRow {
  id: string;
  slug: string;
  name: string;
  short_code: string;
  institution_type: InstitutionKind;
  region_state: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StreamRow {
  id: string;
  slug: string;
  name: string;
  icon_code: string;
  description: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProfileRow {
  id: string;
  display_name: string | null;
  role: UserRole;
  institution_id: string | null;
  preferred_stream_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubjectRow {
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
}

export interface TopicRow {
  id: string;
  subject_id: string;
  slug: string;
  unit_label: string;
  title: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PyqPaperRow {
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
}

export interface StudyNoteRow {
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
}

export interface ResourceBookmarkRow {
  id: string;
  user_id: string;
  resource_kind: BookmarkResourceKind;
  pyq_id: string | null;
  note_id: string | null;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      institutions: {
        Row: InstitutionRow;
        Insert: Omit<InstitutionRow, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<Omit<InstitutionRow, "id" | "created_at" | "updated_at">>;
      };
      streams: {
        Row: StreamRow;
        Insert: Omit<StreamRow, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<Omit<StreamRow, "id" | "created_at" | "updated_at">>;
      };
      profiles: {
        Row: ProfileRow;
        Insert: Omit<ProfileRow, "created_at" | "updated_at">;
        Update: Partial<Omit<ProfileRow, "id" | "created_at" | "updated_at">>;
      };
      subjects: {
        Row: SubjectRow;
        Insert: Omit<SubjectRow, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<Omit<SubjectRow, "id" | "created_at" | "updated_at">>;
      };
      topics: {
        Row: TopicRow;
        Insert: Omit<TopicRow, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<Omit<TopicRow, "id" | "created_at" | "updated_at">>;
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
      };
      resource_bookmarks: {
        Row: ResourceBookmarkRow;
        Insert: Omit<ResourceBookmarkRow, "id" | "created_at"> & { id?: string };
        Update: never;
      };
    };
  };
}

export type PublicTableName = keyof Database["public"]["Tables"];
export type TableRow<T extends PublicTableName> =
  Database["public"]["Tables"][T]["Row"];
export type TableInsert<T extends PublicTableName> =
  Database["public"]["Tables"][T]["Insert"];
export type TableUpdate<T extends PublicTableName> =
  Database["public"]["Tables"][T]["Update"];
