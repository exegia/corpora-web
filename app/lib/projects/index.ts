// Data-access layer for the Project Workspace feature.
// Contract: specs/001-project-workspace/contracts/data-access.md
// Route modules import ONLY from this barrel — never supabase-js directly,
// never a submodule path.
import * as errors from "./errors";
import * as mutations from "./mutations";
import * as queries from "./queries";
import * as rules from "./rules";

export type {
    AttachedLicense,
    CategoryType,
    Classification,
    CorpusCommit,
    CorpusLink,
    CorpusOption,
    CorpusSource,
    DataErrorCode,
    DocumentType,
    LanguageType,
    LicenseStatus,
    ProjectCorpus,
    ProjectCreator,
    ProjectDetail,
    ProjectOrganization,
    ProjectStatus,
    ProjectSummary,
    ScripturalType,
} from "./types"

export * from "./constants"

const Project = {
  Errors: errors,
  Mutations: mutations,
  Queries: queries,
  Rules: rules,
}

export default Project
