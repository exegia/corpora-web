import type { ProjectCreator } from "./types";

// ---- Vocabularies (002; mirrors the shared domain enums + DB CHECKs) ------
// The matching type aliases are derived from these lists in types.ts.

export const PROJECT_STATUSES = [
  "draft",
  "started",
  "ready-for-review",
  "published",
  "failed",
] as const

/**
 * Core's DocumentType (corpora-core contracts/document-types/v1): the document
 * type drives conversion, and the DB CHECK on projects.type accepts only these.
 */
export const DOCUMENT_TYPES = ["book", "scripture", "document", "letter"] as const

export const LANGUAGE_TYPES = [
  "hebrew",
  "greek",
  "syriac",
  "arabic",
  "aramaic",
  "protoCuneiform",
  "akkadian",
  "ugaritic",
  "pali",
  "latin",
  "dutch",
  "french",
  "italian",
  "english",
] as const

export const CATEGORY_TYPES = [
  "biblical",
  "religious",
  "literary",
  "historical",
  "paratext",
] as const

/** Types that require a source language (FR-006). */
export const SCRIPTURAL_TYPES = ["scripture"] as const

// ---- Select column lists --------------------------------------------------

export const PROJECT_COLUMNS = "id, name, description, status, type, created_at, updated_at"

export const PROJECT_DETAIL_COLUMNS = `${PROJECT_COLUMNS}, owner_id, language, category,
  user_directory ( id, name, username ),
  organizations ( id, name, website ),
  project_licences ( agreed_at,
    licences ( id, title, url, domain_content, domain_data, domain_software, family, maintainer, status ),
    user_directory ( id, name, username ) )`

export const UNKNOWN_CREATOR: ProjectCreator = { id: "", name: null, username: "unknown" }
