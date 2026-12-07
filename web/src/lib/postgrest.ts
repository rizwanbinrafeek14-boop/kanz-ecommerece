/**
 * Makes user-typed search text safe to put inside a PostgREST filter string such as `.or("name.ilike.%term%,…")`.
 * Those strings are parsed by PostgREST, so characters with a meaning there — commas and parentheses (separators),
 * double quotes and backslashes (quoting), * and % (wildcards) — are replaced by spaces. Values passed to .eq(), .ilike() etc.
 * as separate arguments do not need this: the client encodes them.
 */
export const filterTerm = (q: string, max = 80) => q.replace(/[%*,()"\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
