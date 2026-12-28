/** What a check found, by the entries of the label: people compare it with the product they hold. */
import { key } from './engine.js';

// The plainest reason comes first when several names on a list are about the same entry.
const REASONS = ['same', 'alias', 'group', 'words', 'relative', 'blend', 'misread', 'related'];

/**
 * Sums up the result of a `Checker`:
 *
 * - `label`: every entry in order, as `{text, mark, number}`. The mark is `avoid`, `check`,
 *   `unread` for a name that is not known, or null. Numbers refer to `found`.
 * - `found`: the entries to know about, those to avoid first, each with its `reasons`. A reason has
 *   the name on the list, and in `also` those that mean the same ingredient
 * - `unread`: `{text, suggestion}` for entries that nothing could be said about
 * - `unknown`: names on the list that labels do not use, so that they could not be checked
 * - `broad`: names on the list that were not found, but that names alone cannot rule out
 */
export function summarize(result) {
  const entries = new Map();
  for (const finding of result.findings)
    for (const index of finding.entries) {
      const text = result.ingredients[index].raw;
      const id = key(text);
      if (!entries.has(id)) entries.set(id, { text, first: index, reasons: [] });
      const { how, kind, avoided, also, meant, group, one } = finding;
      const reasons = entries.get(id).reasons;
      if (!reasons.some((r) => r.avoided === avoided))
        reasons.push({ how, kind, avoided, ...(also && { also }), meant, one: one ?? group?.one, many: group?.many });
    }
  const found = [...entries.values()].map((entry) => {
    const certain = entry.reasons.filter((reason) => reason.kind === 'conflict');
    return {
      text: entry.text,
      first: entry.first,
      kind: certain.length ? 'avoid' : 'check',
      reasons: (certain.length ? certain : entry.reasons)
        .map(({ kind, ...reason }) => reason)
        .sort((a, b) => REASONS.indexOf(a.how) - REASONS.indexOf(b.how)),
    };
  });
  found.sort((a, b) => (a.kind === b.kind ? a.first - b.first : a.kind === 'avoid' ? -1 : 1));
  const numbers = new Map(found.map((entry, i) => [key(entry.text), i + 1]));
  const suggestions = new Map(result.suggestions.map(({ raw, name }) => [raw, name]));
  const unread = [...new Set(result.unresolved)].filter((text) => !numbers.has(key(text)));
  return {
    label: result.ingredients.map((entry) => {
      const number = numbers.get(key(entry.raw)) ?? null;
      const mark = number ? found[number - 1].kind : entry.id === null ? 'unread' : null;
      return { text: entry.raw, mark, number };
    }),
    found: found.map(({ text, kind, reasons }) => ({ text, kind, reasons })),
    unread: unread.map((text) => ({ text, suggestion: suggestions.get(text) ?? null })),
    unknown: result.findings.filter((f) => f.how === 'unknown').map((f) => f.avoided),
    broad: result.findings.filter((f) => f.how === 'broad').map((f) => f.avoided),
  };
}
