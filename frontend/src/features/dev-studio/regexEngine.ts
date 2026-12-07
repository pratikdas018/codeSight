export interface RegexRequest {
  pattern: string;
  flags: string;
  sample: string;
  replacement: string;
}
export interface RegexMatch {
  text: string;
  start: number;
  end: number;
  groups: (string | null)[];
  named: Record<string, string | null>;
  indices?: ([number, number] | null)[];
}
export interface RegexResult {
  matches: RegexMatch[];
  replacement: string | null;
  truncated: boolean;
  error?: string;
}
export const REGEX_LIMITS = {
  pattern: 2000,
  sample: 20000,
  replacement: 1000,
  matches: 500,
  output: 100000,
};
export function evaluateRegex(input: RegexRequest): RegexResult {
  if (
    input.pattern.length > REGEX_LIMITS.pattern ||
    input.sample.length > REGEX_LIMITS.sample ||
    input.replacement.length > REGEX_LIMITS.replacement
  )
    throw new Error(
      "Limit: pattern 2,000, text 20,000, replacement 1,000 UTF-16 code units.",
    );
  // Never sanitize flags: errors must be visible, including mutually exclusive u/v.
  const regex = new RegExp(input.pattern, input.flags),
    matches: RegexMatch[] = [];
  const repeat = regex.global;
  let match: RegExpExecArray | null;
  let truncated = false;
  while ((match = regex.exec(input.sample)) !== null) {
    if (matches.length === REGEX_LIMITS.matches) {
      truncated = true;
      break;
    }
    const extended = match as RegExpExecArray & {
      indices?: ([number, number] | undefined)[];
    };
    matches.push({
      text: match[0],
      start: match.index,
      end: match.index + match[0].length,
      groups: match.slice(1).map((x) => x ?? null),
      named: Object.fromEntries(
        Object.entries(match.groups ?? {}).map(([k, v]) => [k, v ?? null]),
      ),
      indices: extended.indices?.map((x) => x ?? null),
    });
    if (!repeat) break;
    if (!match[0].length) {
      const at = regex.lastIndex;
      const unicode = input.flags.includes("u") || input.flags.includes("v");
      regex.lastIndex =
        at + (unicode && (input.sample.codePointAt(at) ?? 0) > 0xffff ? 2 : 1);
    }
  }
  if (truncated) return { matches, replacement: null, truncated };
  let output = "",
    cursor = 0;
  for (const m of matches) {
    const substituted = input.replacement.replace(
      /\$([$&`']|\d{1,2}|<[^>]*>)/g,
      (token, key: string) => {
        if (key === "$") return "$";
        if (key === "&") return m.text;
        if (key === "`") return input.sample.slice(0, m.start);
        if (key === "'") return input.sample.slice(m.end);
        if (key.startsWith("<"))
          return Object.keys(m.named).length
            ? Object.prototype.hasOwnProperty.call(m.named, key.slice(1, -1))
              ? (m.named[key.slice(1, -1)] ?? "")
              : ""
            : token;
        const n = Number(key);
        if (n > 0 && n <= m.groups.length) return m.groups[n - 1] ?? "";
        const first = Number(key[0]);
        return key.length === 2 && first > 0 && first <= m.groups.length
          ? (m.groups[first - 1] ?? "") + key[1]
          : token;
      },
    );
    if (
      output.length + m.start - cursor + substituted.length >
      REGEX_LIMITS.output
    )
      throw new Error(
        "Replacement preview exceeds 100,000 characters. Narrow the pattern or shorten the replacement.",
      );
    output += input.sample.slice(cursor, m.start) + substituted;
    cursor = m.end;
  }
  output += input.sample.slice(cursor);
  if (output.length > REGEX_LIMITS.output)
    throw new Error("Replacement preview exceeds 100,000 characters.");
  return { matches, replacement: output, truncated };
}
