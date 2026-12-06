import { formatCrore } from '../pilot/trent-accounts';
import type { CorpusPassage, PassagePermissions } from './corpus';

export type SentPassage = CorpusPassage & { permissions: PassagePermissions };

export type ResolvedCitation = {
  readonly passageId: string;
  readonly filingUrl: string;
  readonly label: string;
  readonly period: string;
  readonly units: string;
  readonly scope: 'consolidated' | 'standalone';
  readonly figureCentiCrore?: number;
};

export type CitationResolution = { citations: ResolvedCitation[] } | { error: string };

/** Citations resolve on the server from IDs actually sent for this turn. */
export function resolveCitations(citedIds: readonly string[], sentPassages: readonly SentPassage[]): CitationResolution {
  const byId = new Map(sentPassages.map((passage) => [passage.id, passage]));
  const citations: ResolvedCitation[] = [];
  for (const id of citedIds) {
    const passage = byId.get(id);
    if (!passage) return { error: `citation not sent this turn: ${id}` };
    citations.push({
      passageId: passage.id,
      filingUrl: passage.filingUrl,
      label: passage.filingLocator,
      period: passage.period,
      units: passage.units,
      scope: passage.scope,
      figureCentiCrore: passage.figureCentiCrore,
    });
  }
  return { citations };
}

export type SupportCheck = { ok: true } | { ok: false; reason: string };

/**
 * Every ₹ crore figure in the answer must come from a cited passage, and a
 * scope named in the answer must match the cited scope. An unrelated citation
 * cannot support the claim.
 */
export function checkClaimSupport(answer: string, citations: readonly ResolvedCitation[]): SupportCheck {
  if (!citations.length) return { ok: false, reason: 'answer cites no passage' };
  const figures = answer.match(/₹[\d,]+\.\d{2}\s*crore/g) ?? [];
  for (const figure of figures) {
    const supported = citations.some(
      (citation) => citation.figureCentiCrore !== undefined && figure.startsWith(formatCrore(citation.figureCentiCrore).replace(' crore', '')) && citation.units === '₹ crore',
    );
    if (!supported) return { ok: false, reason: `unsupported figure: ${figure}` };
  }
  if (/\bstandalone\b/i.test(answer) && citations.some((c) => c.scope !== 'standalone')) {
    return { ok: false, reason: 'answer names standalone scope against consolidated evidence' };
  }
  if (/\bconsolidated\b/i.test(answer) && citations.some((c) => c.scope !== 'consolidated')) {
    return { ok: false, reason: 'answer names consolidated scope against standalone evidence' };
  }
  return { ok: true };
}
