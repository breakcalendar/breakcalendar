// Dataset types — mirror district-dataset-schema.json / DATASET-SPEC.md.
// Dates are ISO "YYYY-MM-DD" or the literal string "unpublished".
// Optional fields may be absent in district files; code must default them.

export type DateOrUnpublished = string; // "YYYY-MM-DD" | "unpublished"

export interface BreakRange {
  start: DateOrUnpublished;
  end: DateOrUnpublished;
  students_return?: string | null; // ISO date, null, or (legacy) "unpublished"
  note?: string;
}

export interface AdditionalBreak {
  name: string;
  start: DateOrUnpublished;
  end: DateOrUnpublished;
  students_return?: string | null;
  note?: string;
}

export interface NamedDate {
  name: string;
  date: string;
}

export interface MakeupDay {
  date: string;
  note: string;
}

export interface YearRecord {
  calendar_variant: string;
  applies_to: string;
  source_landing_url: string;
  source_file_url: string;
  source_type: 'PDF' | 'HTML' | 'PDF+HTML';
  source_file_sha256?: string | null;
  board_approved_date?: string | null;
  document_updated_date?: string | null;
  checked_on: string;
  extraction_method?: string;
  revision_notes?: string;
  first_day_students: DateOrUnpublished;
  last_day_students: DateOrUnpublished;
  thanksgiving_break: BreakRange;
  winter_break: BreakRange;
  spring_break: BreakRange;
  fall_break?: BreakRange | null;
  additional_breaks?: AdditionalBreak[];
  federal_holiday_closures?: NamedDate[];
  other_no_school_days?: NamedDate[];
  teacher_workdays_no_students?: string[];
  early_release_days?: string[];
  early_release_note?: string;
  makeup_contingency_days?: MakeupDay[];
  instructional_days_total?: number | null;
  notes?: string;
}

export interface District {
  district_name: string;
  short_name: string;
  state: string; // USPS code incl. DC
  city: string;
  slug: string;
  enrollment_rank?: number | null;
  enrollment_approx?: number | null;
  enrollment_year?: string | null;
  official_website: string;
  years: Record<string, YearRecord>;
}

export interface StateInfo {
  name: string;
  slug: string;
  code: string;
  agency_name: string;
  agency_url: string;
  neighbors: string[]; // state slugs
}
