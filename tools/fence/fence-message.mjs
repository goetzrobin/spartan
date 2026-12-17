// The grammar of a fence message: the text a lint rule, a check tool, a git hook, a CLI healthcheck
// or a runtime guard prints when it refuses something.
//
//   [<context>: ]<what>. <why>. Fix: <step>
//
// - <context> is optional source context with no spaces, such as `ratchet:`, `BrnPopover:` or
//   `libs/x/src/y.ts:12:`; several may follow each other.
// - <what> names the failure in one sentence, <why> says why it is refused in one sentence.
// - <step> is one sentence after `Fix: ` and holds at least one code span (text between backticks)
//   that names a command, a file or the replacement to write.
// - The message is one line. Lines after it are details (a list of findings) and are indented.

const CONTEXT = /^(?:[^\s`]+: )+/;
const CODE_SPAN = /`[^`\n]+`/g;
const SENTENCE_END = /\.(?:\s+|$)/;

function mask(text) {
	const spans = [];
	const masked = text.replace(CODE_SPAN, (span) => {
		spans.push(span);
		return `\u0000${spans.length - 1}\u0000`;
	});
	return { masked, spans };
}

function sentences(text) {
	return text
		.split(/(?<=\.)\s+/)
		.map((sentence) => sentence.trim())
		.filter((sentence) => sentence.length > 0);
}

function hasWords(text) {
	return /\p{L}/u.test(text.replace(/\u0000\d+\u0000/g, ''));
}

/**
 * The ways a message breaks the fence-message grammar. An empty list means the message is valid.
 * @param {string} message
 * @returns {string[]}
 */
export function fenceProblems(message) {
	if (typeof message !== 'string' || message.trim() === '') return ['the message is empty'];
	const [first, ...details] = message.split('\n');
	const problems = [];
	for (const detail of details) {
		if (detail.trim() !== '' && !/^\s/.test(detail)) {
			problems.push(`detail line "${detail}" is not indented; a fence message is one line plus indented details`);
		}
	}
	const body = first.replace(CONTEXT, '');
	const { masked, spans } = mask(body);
	if (masked.includes('`')) problems.push('a code span is not closed');
	const parts = masked.split('Fix: ');
	if (parts.length !== 2) {
		problems.push(parts.length === 1 ? 'there is no "Fix: <step>"' : 'there is more than one "Fix:"; give one step');
		return problems;
	}
	const [head, step] = parts;
	if (!/\.\s$/.test(head)) problems.push('the sentence before "Fix:" does not end with a period');
	const said = sentences(head);
	if (said.length < 2) problems.push('there is no separate <why> sentence before "Fix:"; write "<what>. <why>."');
	if (said.length > 2) {
		problems.push(`"<what>. <why>." is ${said.length} sentences before "Fix:"; keep one sentence each`);
	}
	for (const sentence of said) {
		if (!hasWords(sentence)) problems.push(`"${sentence}" is not a sentence`);
	}
	const stepText = step.trim();
	if (!hasWords(stepText) && !/\u0000\d+\u0000/.test(stepText)) problems.push('the fix step is empty');
	if (!/\u0000\d+\u0000/.test(stepText)) {
		problems.push('the fix step has no code span; name the command, file or replacement in `backticks`');
	}
	const inner = stepText.replace(/\.$/, '');
	if (SENTENCE_END.test(inner)) problems.push('the fix step is more than one sentence');
	if (spans.some((span) => span.slice(1, -1).trim() === '')) problems.push('a code span is empty');
	return problems;
}

/**
 * Throws when the message breaks the grammar, naming every problem.
 * @param {string} message
 */
export function assertFenceMessage(message) {
	const problems = fenceProblems(message);
	if (problems.length > 0) {
		throw new Error(`not a fence message (${problems.join('; ')}):\n  ${message.split('\n').join('\n  ')}`);
	}
}

/**
 * Replaces each `{{name}}` placeholder of an ESLint message with a sample value.
 * @param {string} template
 * @param {(name: string) => string} [sample]
 */
export function interpolate(template, sample = (name) => `sample${name[0].toUpperCase()}${name.slice(1)}`) {
	return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, name) => sample(name));
}
