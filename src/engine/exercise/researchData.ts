import compact from "./data/research-catalog.compact.json";
import registry from "./data/source-registry.json";
import type { SetupOption } from "./types";

/** Rekord źródłowego katalogu badawczego po rozpakowaniu `{...defaults, ...record}` (niezależne kopie). */
export interface ResearchRecord {
  id: string; nameEn: string; namePl: string; module: string; family: string; variantOf: string | null;
  primaryAdaptation: string; skillDemand: "foundation" | "practised" | "advanced"; prerequisites: string[];
  supervision: "standard" | "qualified_required"; programmingUnit: string; minimumAge: number; evidenceScope: string;
  sourceTags: string[]; reviewStatus: "research_candidate"; mediaStatus: string; autoPublish: false;
  partnerRequirement: string; roleHints: string[]; parameterRequirements: string[]; contractionTypeHint: string;
  doseCountingRequirements: string[]; setupOptions: SetupOption[];
}
interface Compact { recordCount: number; defaults: Record<string, unknown>; exercises: Array<Record<string, unknown>> }
export const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

export function expandCatalog(c: Compact = compact as unknown as Compact): ResearchRecord[] {
  return c.exercises.map((r) => ({ ...clone(c.defaults), ...clone(r) }) as unknown as ResearchRecord);
}
export const RESEARCH: ResearchRecord[] = expandCatalog();
export const SOURCES = registry.sources;
export const SOURCE_TAGS: Record<string, string[]> = registry.catalogTagMap;

export const SOURCE_IDS = new Set(registry.sources.map((s) => s.id));
/** Tag katalogu → konkretne źródła; tag będący ID źródła wskazuje to źródło, pusta lista = jawny brak przypisania. */
export function sourcesForTags(tags: string[]): string[] {
  const out = new Set<string>();
  for (const t of tags) for (const s of SOURCE_TAGS[t] ?? (SOURCE_IDS.has(t) ? [t] : [])) out.add(s);
  return [...out];
}

