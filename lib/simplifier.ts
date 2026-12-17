import type {
  Exam,
  InstructionSuggestion,
  SimplificationRuleId,
  SimplificationRuleMeta,
  SimplificationRuleTrace,
} from './types';

export const SIMPLIFICATION_RULES: SimplificationRuleMeta[] = [
  {
    id: 'ACADEMIC_FILLER',
    name: 'Replace Academic Filler',
    description:
      'Replaces wordy boilerplate ("In order to determine" -> "To find", "It is necessary that you" -> "You must", "prior to" -> "before", "subsequent to" -> "after", "utilize" -> "use", "demonstrate" -> "show").',
    reversible: true,
  },
  {
    id: 'SPLIT_COMPOUND',
    name: 'Split Compound Clauses',
    description:
      'Breaks long compound instruction sentences at conjunctions ("and", "but", "so", "because") into shorter lines.',
    reversible: true,
  },
  {
    id: 'BOLD_NEGATION',
    name: 'Emphasize Negation Traps',
    description:
      'Formats qualifying traps (NOT, EXCEPT, LEAST, NEVER, ONLY) in bold uppercase using case-insensitive word-boundary matching.',
    reversible: true,
  },
  {
    id: 'CHUNK_WORD_PROBLEM',
    name: 'Chunk Multi-Clause Directives',
    description:
      'Separates multi-clause procedural setups into a "Given:" bullet list and a "Find:" action line.',
    reversible: true,
  },
  {
    id: 'PROTECTED_TERMS',
    name: 'Preserve Key Course Terms',
    description:
      'Locks domain vocabulary against rewriting and marks occurrences for underlined Key Course Terms display.',
    reversible: true,
  },
];

export const NEGATION_TRAP_REGEX = /\b(not|except|least|never|only)\b/gi;

interface FillerReplacement {
  pattern: RegExp;
  label: string;
  replace: (match: string) => string;
}

function matchCase(source: string, target: string): string {
  if (!source) return target;
  const firstChar = source.charAt(0);
  if (firstChar === firstChar.toUpperCase() && firstChar !== firstChar.toLowerCase()) {
    return target.charAt(0).toUpperCase() + target.slice(1);
  }
  return target;
}

const FILLER_REPLACEMENTS: FillerReplacement[] = [
  {
    pattern: /\bin order to determine\b/gi,
    label: '"In order to determine" -> "To find"',
    replace: (m) => matchCase(m, 'to find'),
  },
  {
    pattern: /\bit is necessary that you\b/gi,
    label: '"It is necessary that you" -> "You must"',
    replace: (m) => matchCase(m, 'you must'),
  },
  {
    pattern: /\bprior to\b/gi,
    label: '"prior to" -> "before"',
    replace: (m) => matchCase(m, 'before'),
  },
  {
    pattern: /\bsubsequent to\b/gi,
    label: '"subsequent to" -> "after"',
    replace: (m) => matchCase(m, 'after'),
  },
  {
    pattern: /\butilizing\b/gi,
    label: '"utilizing" -> "using"',
    replace: (m) => matchCase(m, 'using'),
  },
  {
    pattern: /\butilized\b/gi,
    label: '"utilized" -> "used"',
    replace: (m) => matchCase(m, 'used'),
  },
  {
    pattern: /\butilize\b/gi,
    label: '"utilize" -> "use"',
    replace: (m) => matchCase(m, 'use'),
  },
  {
    pattern: /\bdemonstrates\b/gi,
    label: '"demonstrates" -> "shows"',
    replace: (m) => matchCase(m, 'shows'),
  },
  {
    pattern: /\bdemonstrated\b/gi,
    label: '"demonstrated" -> "showed"',
    replace: (m) => matchCase(m, 'showed'),
  },
  {
    pattern: /\bdemonstrate\b/gi,
    label: '"demonstrate" -> "show"',
    replace: (m) => matchCase(m, 'show'),
  },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Masks protected domain terms before rule transforms so no rule can alter them.
 */
function maskProtectedTerms(
  text: string,
  protectedTerms: string[],
): { masked: string; tokens: Map<string, string>; matchedTerms: string[] } {
  const tokens = new Map<string, string>();
  const matchedTerms: string[] = [];
  if (protectedTerms.length === 0) {
    return { masked: text, tokens, matchedTerms };
  }

  const sorted = [...new Set(protectedTerms.map((t) => t.trim()).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  );
  if (sorted.length === 0) {
    return { masked: text, tokens, matchedTerms };
  }

  const pattern = new RegExp(`\\b(${sorted.map(escapeRegex).join('|')})\\b`, 'gi');
  let index = 0;
  const masked = text.replace(pattern, (match) => {
    const key = `__KEY_TERM_${index}__`;
    index += 1;
    tokens.set(key, match);
    if (!matchedTerms.some((t) => t.toLowerCase() === match.toLowerCase())) {
      matchedTerms.push(match);
    }
    return key;
  });

  return { masked, tokens, matchedTerms };
}

function unmaskProtectedTerms(text: string, tokens: Map<string, string>): string {
  let result = text;
  for (const [key, originalTerm] of tokens.entries()) {
    result = result.split(key).join(originalTerm);
  }
  return result;
}

function applyAcademicFiller(text: string): {
  output: string;
  details: string[];
} {
  let output = text;
  const details: string[] = [];
  for (const rule of FILLER_REPLACEMENTS) {
    if (rule.pattern.test(output)) {
      rule.pattern.lastIndex = 0;
      output = output.replace(rule.pattern, (m) => rule.replace(m));
      details.push(rule.label);
    }
    rule.pattern.lastIndex = 0;
  }
  return { output, details };
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function splitSentenceAtConjunctions(sentence: string): {
  lines: string[];
  splits: string[];
} {
  // Split at clause-level conjunctions where both halves carry substantive clause length (>= 4 words).
  const splits: string[] = [];
  const clauseRegex = /(?:,\s+(and|but|so)\s+|\s+(because)\s+)/gi;

  let current = sentence.trim();
  const pieces: string[] = [];
  let safety = 0;

  while (safety < 8) {
    safety += 1;
    clauseRegex.lastIndex = 0;
    let chosenMatch: RegExpExecArray | null = null;
    let match: RegExpExecArray | null;

    while ((match = clauseRegex.exec(current)) !== null) {
      const conj = (match[1] ?? match[2] ?? '').toLowerCase();
      const left = current.slice(0, match.index).trim();
      const right = current.slice(match.index + match[0].length).trim();

      if (countWords(left) >= 4 && countWords(right) >= 4) {
        chosenMatch = match;
        splits.push(`Split at "${conj}"`);
        break;
      }
    }

    if (!chosenMatch) {
      pieces.push(current);
      break;
    }

    const conj = (chosenMatch[1] ?? chosenMatch[2] ?? '').toLowerCase();
    const left = current.slice(0, chosenMatch.index).trim().replace(/[,;]+$/, '');
    const rightRaw = current.slice(chosenMatch.index + chosenMatch[0].length).trim();
    const prefix = conj === 'because' ? 'Because ' : conj === 'so' ? 'So ' : conj === 'but' ? 'But ' : '';
    const formattedLeft = /[.!?]$/.test(left) ? left : `${left}.`;
    const formattedRight =
      prefix.length > 0
        ? `${prefix}${rightRaw.charAt(0).toLowerCase()}${rightRaw.slice(1)}`
        : `${rightRaw.charAt(0).toUpperCase()}${rightRaw.slice(1)}`;

    pieces.push(formattedLeft);
    current = formattedRight;
  }

  return { lines: pieces, splits };
}

function applySplitCompound(text: string): {
  output: string;
  details: string[];
} {
  const paragraphs = text.split(/\n+/);
  const details: string[] = [];
  const nextParagraphs: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;

    // Skip lines already structured as Given/Find
    if (/^(Given:|Find:|- )/i.test(trimmed)) {
      nextParagraphs.push(trimmed);
      continue;
    }

    const sentences = trimmed.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [trimmed];
    const expanded: string[] = [];

    for (const sentence of sentences) {
      const { lines, splits } = splitSentenceAtConjunctions(sentence);
      if (splits.length > 0) {
        details.push(...splits);
      }
      expanded.push(...lines);
    }

    nextParagraphs.push(expanded.join('\n'));
  }

  return { output: nextParagraphs.join('\n'), details };
}

function applyBoldNegation(text: string): {
  output: string;
  details: string[];
} {
  const details: string[] = [];
  NEGATION_TRAP_REGEX.lastIndex = 0;

  // Avoid double-bolding already bolded tokens like **NOT**
  const output = text.replace(
    /(\*\*)?\b(not|except|least|never|only)\b(\*\*)?/gi,
    (full, pre, word, post) => {
      if (pre && post) {
        return full;
      }
      const upper = String(word).toUpperCase();
      if (!details.includes(upper)) {
        details.push(`Bolded "${upper}"`);
      }
      return `**${upper}**`;
    },
  );

  NEGATION_TRAP_REGEX.lastIndex = 0;
  return { output, details };
}

function applyChunkWordProblem(text: string): {
  output: string;
  details: string[];
} {
  const normalized = text.replace(/\s+/g, ' ').trim();
  // Detect multi-clause setup + goal directives (Given ... / Suppose ... / If ... + determine/find/calculate/identify/what...)
  const hasSetupSignal = /\b(given|suppose|assuming|if there are|with a)\b/i.test(normalized);
  const goalMatch = normalized.match(
    /(?:,\s*|\.\s+|\band\s+)(determine|find|calculate|compute|identify|allocate|what is|how many|how much)\b(.+)$/i,
  );

  if (!hasSetupSignal || !goalMatch || goalMatch.index === undefined) {
    return { output: text, details: [] };
  }

  const setupPortion = normalized.slice(0, goalMatch.index).trim().replace(/[,;]+$/, '');
  const verb = goalMatch[1] ?? 'Find';
  const rest = (goalMatch[2] ?? '').trim().replace(/^[,\s]+/, '');
  const findLine = `${verb.charAt(0).toUpperCase()}${verb.slice(1)} ${rest}`.replace(/\s+/g, ' ').trim();

  // Split setup portion into bullet clauses at ", and given", ", and ", ";" or ". "
  const rawClauses = setupPortion
    .split(/(?:;\s*|\.\s+|,\s+and\s+(?=given\b|that\b|if\b|when\b|with\b))/i)
    .map((c) => c.trim())
    .map((c) => c.replace(/^given\s+(?:that\s+)?/i, '').replace(/[,;]+$/, '').trim())
    .filter((c) => c.length > 0);

  if (rawClauses.length < 2) {
    return { output: text, details: [] };
  }

  const bullets = rawClauses.map((clause) => `- ${clause.charAt(0).toUpperCase()}${clause.slice(1)}`);
  const formatted = `Given:\n${bullets.join('\n')}\nFind: ${findLine}`;

  return {
    output: formatted,
    details: [`Chunked ${rawClauses.length} setup conditions into Given/Find format`],
  };
}

export interface SimplifyOptions {
  enabledRules: SimplificationRuleId[];
  protectedTerms: string[];
}

export interface SimplifyResult {
  suggestionText: string;
  ruleIds: SimplificationRuleId[];
  ruleTraces: SimplificationRuleTrace[];
  matchedProtectedTerms: string[];
}

export function simplifyInstructionText(text: string, options: SimplifyOptions): SimplifyResult {
  const enabled = new Set(options.enabledRules);
  const { masked, tokens, matchedTerms } = maskProtectedTerms(text, options.protectedTerms);

  let working = masked;
  const ruleIds: SimplificationRuleId[] = [];
  const ruleTraces: SimplificationRuleTrace[] = [];

  if (enabled.has('ACADEMIC_FILLER')) {
    const res = applyAcademicFiller(working);
    working = res.output;
    if (res.details.length > 0) {
      ruleIds.push('ACADEMIC_FILLER');
      ruleTraces.push({
        ruleId: 'ACADEMIC_FILLER',
        label: 'Replace Academic Filler',
        matchCount: res.details.length,
        details: res.details,
      });
    }
  }

  if (enabled.has('CHUNK_WORD_PROBLEM')) {
    const res = applyChunkWordProblem(working);
    working = res.output;
    if (res.details.length > 0) {
      ruleIds.push('CHUNK_WORD_PROBLEM');
      ruleTraces.push({
        ruleId: 'CHUNK_WORD_PROBLEM',
        label: 'Chunk Multi-Clause Directives',
        matchCount: res.details.length,
        details: res.details,
      });
    }
  }

  if (enabled.has('SPLIT_COMPOUND')) {
    const res = applySplitCompound(working);
    working = res.output;
    if (res.details.length > 0) {
      ruleIds.push('SPLIT_COMPOUND');
      ruleTraces.push({
        ruleId: 'SPLIT_COMPOUND',
        label: 'Split Compound Clauses',
        matchCount: res.details.length,
        details: res.details,
      });
    }
  }

  if (enabled.has('BOLD_NEGATION')) {
    const res = applyBoldNegation(working);
    working = res.output;
    if (res.details.length > 0) {
      ruleIds.push('BOLD_NEGATION');
      ruleTraces.push({
        ruleId: 'BOLD_NEGATION',
        label: 'Emphasize Negation Traps',
        matchCount: res.details.length,
        details: res.details,
      });
    }
  }

  const finalText = unmaskProtectedTerms(working, tokens).trim();

  if (enabled.has('PROTECTED_TERMS') && matchedTerms.length > 0) {
    ruleIds.push('PROTECTED_TERMS');
    ruleTraces.push({
      ruleId: 'PROTECTED_TERMS',
      label: 'Preserve Key Course Terms',
      matchCount: matchedTerms.length,
      details: matchedTerms.map((term) => `Preserved "${term}"`),
    });
  }

  return {
    suggestionText: finalText,
    ruleIds,
    ruleTraces,
    matchedProtectedTerms: matchedTerms,
  };
}

/**
 * Generates deterministic InstructionSuggestions ONLY for top-level instructions
 * and blocks marked isInstruction: true. Never modifies actual exam questions.
 */
export function generateInstructionSuggestions(
  exam: Exam,
  options: SimplifyOptions,
): InstructionSuggestion[] {
  const suggestions: InstructionSuggestion[] = [];

  if (exam.instructions.trim().length > 0) {
    const res = simplifyInstructionText(exam.instructions, options);
    if (res.suggestionText !== exam.instructions.trim()) {
      suggestions.push({
        id: 'inst-top-level',
        targetLabel: 'Exam Instructions',
        original: exam.instructions.trim(),
        suggestion: res.suggestionText,
        ruleIds: res.ruleIds,
        ruleTraces: res.ruleTraces,
        status: 'pending',
      });
    }
  }

  for (const q of exam.questions) {
    if (!q.isInstruction) continue;
    const blockTerms = [...new Set([...options.protectedTerms, ...(q.protectedTerms ?? [])])];
    const res = simplifyInstructionText(q.prompt, {
      ...options,
      protectedTerms: blockTerms,
    });
    if (res.suggestionText !== q.prompt.trim()) {
      suggestions.push({
        id: `inst-${q.id}`,
        targetLabel: `Section Directive (${q.id})`,
        original: q.prompt.trim(),
        suggestion: res.suggestionText,
        ruleIds: res.ruleIds,
        ruleTraces: res.ruleTraces,
        status: 'pending',
      });
    }
  }

  return suggestions;
}

export function findProtectedTermsInText(text: string, protectedTerms: string[]): string[] {
  const found: string[] = [];
  for (const term of protectedTerms) {
    const trimmed = term.trim();
    if (!trimmed) continue;
    const regex = new RegExp(`\\b${escapeRegex(trimmed)}\\b`, 'i');
    if (regex.test(text) && !found.some((f) => f.toLowerCase() === trimmed.toLowerCase())) {
      found.push(trimmed);
    }
  }
  return found;
}
