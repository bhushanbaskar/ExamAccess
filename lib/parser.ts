import { DEFAULT_PROTECTED_TERMS } from './sample-exam';
import { findProtectedTermsInText } from './simplifier';
import type { Exam, Question } from './types';

function slugId(prefix: string, index: number): string {
  return `${prefix}-${index}`;
}

function tryParseJsonExam(raw: string): Exam | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) return null;

  try {
    const parsed = JSON.parse(trimmed) as Partial<Exam>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.questions)) {
      return null;
    }

    const questions: Question[] = parsed.questions.map((q, idx) => ({
      id: typeof q.id === 'string' && q.id.trim() ? q.id.trim() : slugId('q', idx + 1),
      number: typeof q.number === 'number' ? q.number : idx + 1,
      prompt: String(q.prompt ?? '').trim(),
      options: Array.isArray(q.options) ? q.options.map((o) => String(o)) : undefined,
      answer: typeof q.answer === 'string' ? q.answer : undefined,
      isInstruction: Boolean(q.isInstruction),
      protectedTerms: Array.isArray(q.protectedTerms)
        ? q.protectedTerms.map((t) => String(t))
        : undefined,
    }));

    return {
      id: typeof parsed.id === 'string' && parsed.id.trim() ? parsed.id.trim() : `exam-${Date.now()}`,
      title:
        typeof parsed.title === 'string' && parsed.title.trim()
          ? parsed.title.trim()
          : 'Untitled Examination',
      durationMinutes:
        typeof parsed.durationMinutes === 'number' && parsed.durationMinutes > 0
          ? Math.round(parsed.durationMinutes)
          : 30,
      instructions: typeof parsed.instructions === 'string' ? parsed.instructions.trim() : '',
      questions: questions.filter((q) => q.prompt.length > 0),
    };
  } catch {
    return null;
  }
}

/**
 * Parses raw text/Markdown or JSON into an immutable Exam object.
 * Never rewrites question prompts, numbers, or options.
 */
export function parseRawExamText(
  rawInput: string,
  protectedTerms: string[] = DEFAULT_PROTECTED_TERMS,
): Exam {
  const jsonExam = tryParseJsonExam(rawInput);
  if (jsonExam) {
    return jsonExam;
  }

  const lines = rawInput.replace(/\r\n/g, '\n').split('\n');
  let title = 'Untitled Examination';
  let durationMinutes = 30;
  const instructionLines: string[] = [];
  const questions: Question[] = [];

  let inInstructions = false;
  let currentQuestion: Question | null = null;
  let questionCounter = 0;
  let instructionBlockCounter = 0;

  const flushCurrent = () => {
    if (currentQuestion && currentQuestion.prompt.trim().length > 0) {
      const combined = [
        currentQuestion.prompt,
        ...(currentQuestion.options ?? []),
      ].join(' ');
      const hits = findProtectedTermsInText(combined, protectedTerms);
      if (hits.length > 0) {
        currentQuestion.protectedTerms = hits;
      }
      questions.push(currentQuestion);
    }
    currentQuestion = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      continue;
    }

    // Heading / Title detection
    const titleMatch = line.match(/^(?:#\s+|Title:\s*)(.+)$/i);
    if (titleMatch && questions.length === 0 && !currentQuestion && instructionLines.length === 0) {
      title = titleMatch[1]!.trim();
      continue;
    }

    // Duration detection
    const durationMatch = line.match(/^(?:Duration|Time|Time Limit):\s*(\d+)\s*(?:min|minutes)?$/i);
    if (durationMatch && questions.length === 0 && !currentQuestion) {
      durationMinutes = Math.max(1, Number.parseInt(durationMatch[1]!, 10));
      continue;
    }

    // Top-level instructions header
    const instHeaderMatch = line.match(/^(?:Instructions|Directions):\s*(.*)$/i);
    if (instHeaderMatch && questions.length === 0 && !currentQuestion) {
      inInstructions = true;
      if (instHeaderMatch[1]?.trim()) {
        instructionLines.push(instHeaderMatch[1].trim());
      }
      continue;
    }

    // Explicit inline instruction block marker
    const inlineInstMatch = line.match(/^\[(?:Instruction|Directive)\]\s*(.+)$/i);
    if (inlineInstMatch) {
      flushCurrent();
      inInstructions = false;
      instructionBlockCounter += 1;
      const text = inlineInstMatch[1]!.trim();
      questions.push({
        id: `inst-block-${instructionBlockCounter}`,
        number: 0,
        isInstruction: true,
        prompt: text,
        protectedTerms: findProtectedTermsInText(text, protectedTerms),
      });
      continue;
    }

    // Question start: "1. ...", "1) ...", "Q1: ...", "Question 1: ..."
    const qMatch = line.match(/^(?:Question\s+|Q)?(\d+)[.):]\s+(.+)$/i);
    if (qMatch) {
      flushCurrent();
      inInstructions = false;
      const parsedNum = Number.parseInt(qMatch[1]!, 10);
      questionCounter += 1;
      currentQuestion = {
        id: `q-${parsedNum || questionCounter}`,
        number: parsedNum || questionCounter,
        prompt: qMatch[2]!.trim(),
        options: [],
      };
      continue;
    }

    // Answer key line (hidden in student views)
    const answerMatch = line.match(/^(?:Answer|Key|Correct Answer):\s*(.+)$/i);
    if (answerMatch && currentQuestion) {
      currentQuestion.answer = answerMatch[1]!.trim();
      continue;
    }

    // Multiple-choice option: "A. ...", "A) ...", "(A) ...", "- A. ..."
    const optionMatch = line.match(/^(?:-\s*)?(?:\(([A-H])\)|([A-H])[.):])\s+(.+)$/);
    if (optionMatch && currentQuestion) {
      const optionText = optionMatch[3]!.trim();
      if (!currentQuestion.options) {
        currentQuestion.options = [];
      }
      currentQuestion.options.push(optionText);
      continue;
    }

    if (inInstructions && !currentQuestion) {
      instructionLines.push(line);
      continue;
    }

    if (currentQuestion) {
      // Continuation of question prompt if options haven't started yet
      if (!currentQuestion.options || currentQuestion.options.length === 0) {
        currentQuestion.prompt = `${currentQuestion.prompt} ${line}`.trim();
      } else {
        // Continuation of last option
        const lastIdx = currentQuestion.options.length - 1;
        currentQuestion.options[lastIdx] = `${currentQuestion.options[lastIdx]} ${line}`.trim();
      }
      continue;
    }

    // Fallback: treat preamble lines before Question 1 as instructions (or title if first line)
    if (title === 'Untitled Examination' && instructionLines.length === 0 && line.length <= 100) {
      title = line;
    } else {
      instructionLines.push(line);
    }
  }

  flushCurrent();

  // Remove empty options arrays for open-response questions
  for (const q of questions) {
    if (q.options && q.options.length === 0) {
      delete q.options;
    }
  }

  return {
    id: `exam-${Date.now()}`,
    title,
    durationMinutes,
    instructions: instructionLines.join(' ').trim(),
    questions,
  };
}

/**
 * Formats an Exam back into clean plain text for the paste editor.
 */
export function serializeExamToInputText(exam: Exam): string {
  const parts: string[] = [];
  parts.push(`Title: ${exam.title}`);
  parts.push(`Duration: ${exam.durationMinutes} minutes`);
  if (exam.instructions.trim()) {
    parts.push(`Instructions: ${exam.instructions.trim()}`);
  }
  parts.push('');

  for (const q of exam.questions) {
    if (q.isInstruction) {
      parts.push(`[Instruction] ${q.prompt}`);
      parts.push('');
      continue;
    }
    parts.push(`${q.number}. ${q.prompt}`);
    if (q.options && q.options.length > 0) {
      q.options.forEach((opt, idx) => {
        const letter = String.fromCharCode(65 + idx);
        parts.push(`   ${letter}. ${opt}`);
      });
    }
    if (q.answer) {
      parts.push(`   Answer: ${q.answer}`);
    }
    parts.push('');
  }

  return parts.join('\n').trim();
}
