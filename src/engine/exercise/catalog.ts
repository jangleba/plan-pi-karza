import { LEGACY_TO_RESEARCH, LEGACY_VARIANTS, PUBLISHED_RESEARCH, VARIANTS } from "./variants";
import { RESEARCH, SOURCES, SOURCE_TAGS, SOURCE_IDS, expandCatalog, sourcesForTags, type ResearchRecord } from "./researchData";
import type { ExerciseVariant, ReviewStatus } from "./types";

export { RESEARCH, SOURCES, SOURCE_TAGS, expandCatalog, sourcesForTags };
export type { ResearchRecord };
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/** Spójność: unikalne ID, istniejące odwołania variantOf, brak cykli, wszystkie wpisy to kandydaci z autoPublish=false. */
export function validateCatalog(rows: ResearchRecord[] = RESEARCH): string[] {
  const e: string[] = [];
  const ids = new Set(rows.map((r) => r.id));
  if (ids.size !== rows.length) e.push("zduplikowane id");
  for (const r of rows) {
    if (r.variantOf && !ids.has(r.variantOf)) e.push(`${r.id}: brak ${r.variantOf}`);
    if (r.reviewStatus !== "research_candidate" || r.autoPublish !== false) e.push(`${r.id}: status`);
    for (const t of r.sourceTags) if (!(SOURCE_TAGS[t] || SOURCE_IDS.has(t))) e.push(`${r.id}: tag ${t}`);
  }
  const by = new Map(rows.map((r) => [r.id, r]));
  for (const r of rows) {
    const seen = new Set<string>();
    for (let c: ResearchRecord | undefined = r; c; c = c.variantOf ? by.get(c.variantOf) : undefined) {
      if (seen.has(c.id)) { e.push(`cykl variantOf przy ${r.id}`); break; }
      seen.add(c.id);
    }
  }
  return e;
}

/** Kandydat → wariant w stanie „kandydat”: nie wchodzi do puli produkcyjnej (brak treści, brak publikacji). */
export function candidateToVariant(r: ResearchRecord): ExerciseVariant {
  return {
    id: r.id, version: 1, canonicalId: r.variantOf ?? r.id, nameEn: r.nameEn, namePl: r.namePl, family: r.family,
    movementPatterns: [r.module], jointActions: [], primaryGoal: r.primaryAdaptation, secondaryGoals: [], functions: [],
    roles: r.roleHints as ExerciseVariant["roles"], contraction: r.contractionTypeHint as ExerciseVariant["contraction"], laterality: "not_applicable",
    minimumAge: r.minimumAge, setupOptions: clone(r.setupOptions), prerequisites: [...r.prerequisites], supervision: r.supervision,
    familiarityRequired: false, allowedPrescriptionTypes: [], contentStatus: "incomplete", reviewStatus: r.reviewStatus as ReviewStatus,
    instructionsPl: [], evidence: sourcesForTags(r.sourceTags).map((sourceId) => ({ sourceId, scope: "family_inference" as const, limitations: ["Kontekst rodziny; nie walidacja wariantu."] })),
    cns: 2, loaded: false, loadConvention: "unknown",
  };
}
const PUBLISHED_IDS = new Set(PUBLISHED_RESEARCH.map((v) => v.id));
const MERGED_IDS = new Set(Object.values(LEGACY_TO_RESEARCH).filter((x): x is string => !!x));
/** Kandydaci, którzy NIE weszli do puli (mobilność, scalone duplikaty, bez treści). */
export const CANDIDATES: Record<string, ExerciseVariant> = Object.fromEntries(RESEARCH.filter((r) => !PUBLISHED_IDS.has(r.id)).map((r) => [r.id, candidateToVariant(r)]));

export interface CatalogReport {
  /** Pula produkcyjna razem i w podziale. */
  active: number; legacy: number; publishedResearch: number; extensions: number;
  candidates: number; byModule: Record<string, number>; baseRecords: number; variants: number;
  mergedDuplicates: Array<{ legacyId: string; researchId: string }>;
  legacyWithoutCandidate: string[];
  /** Kandydaci poza pulą: mobilność i scalone duplikaty. */
  notPublished: number; notPublishedByModule: Record<string, number>;
  missing: { media: number; trainerReview: number; relations: number; noSourceTags: number };
  emptySourceTags: string[];
}
export function catalogReport(): CatalogReport {
  const byModule: Record<string, number> = {};
  for (const r of RESEARCH) byModule[r.module] = (byModule[r.module] ?? 0) + 1;
  const merged = Object.entries(LEGACY_TO_RESEARCH).filter(([, r]) => r && RESEARCH.some((x) => x.id === r)).map(([legacyId, r]) => ({ legacyId, researchId: r! }));
  const np: Record<string, number> = {};
  for (const r of RESEARCH) if (!PUBLISHED_IDS.has(r.id) && !MERGED_IDS.has(r.id)) np[r.module] = (np[r.module] ?? 0) + 1;
  return {
    active: Object.keys(VARIANTS).length, legacy: Object.keys(LEGACY_VARIANTS).length, publishedResearch: PUBLISHED_RESEARCH.length, extensions: Object.keys(VARIANTS).length - Object.keys(LEGACY_VARIANTS).length - PUBLISHED_RESEARCH.length,
    candidates: RESEARCH.length, byModule,
    baseRecords: RESEARCH.filter((r) => !r.variantOf).length, variants: RESEARCH.filter((r) => r.variantOf).length,
    mergedDuplicates: merged,
    legacyWithoutCandidate: Object.entries(LEGACY_TO_RESEARCH).filter(([, r]) => !r).map(([id]) => id),
    notPublished: Object.keys(CANDIDATES).length - MERGED_IDS.size, notPublishedByModule: np,
    missing: { media: Object.keys(VARIANTS).length - Object.keys(LEGACY_VARIANTS).length, trainerReview: PUBLISHED_RESEARCH.length, relations: PUBLISHED_RESEARCH.length, noSourceTags: RESEARCH.filter((r) => r.sourceTags.length === 0).length },
    emptySourceTags: RESEARCH.filter((r) => r.sourceTags.length === 0).map((r) => r.id),
  };
}
