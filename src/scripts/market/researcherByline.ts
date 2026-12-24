// Who is in charge of an analysis. The server decides (maya-sawa docs/ANALYSIS_RESEARCHERS.md); older texts have nobody.
export type Researcher = { id: string; name: string; role: string } | null | undefined;

const ENGLISH: Record<string, string> = { chin: 'Chen Tzu-ching' };

export function researcherName(researcher: Researcher, zh: boolean): string {
  return !researcher ? '' : zh ? researcher.name : ENGLISH[researcher.id] ?? researcher.name;
}

export function byline(researcher: Researcher, model: string | undefined, zh: boolean): string {
  return [researcherName(researcher, zh), model].filter(Boolean).join(' · ');
}
