import { createHash } from 'node:crypto';
import path from 'node:path';
import { APPROVALS, finding, normalize, TAMPER_DIR } from './findings.mjs';

const STORIES = /^apps\/ui-stories\/.*\.stories\.ts$/;
const EXAMPLES = /^apps\/app\/src\/app\/pages\/\(components\)\/components\/.*\.(?:example|preview)\.ts$/;
const TEST_PAGES = /^apps\/app\/src\/test-pages\/pages\//;
const RULES = /(?:^|\/)(?:AGENTS|CLAUDE)\.md$/;
const CODEOWNERS = /^(?:\.github\/|docs\/)?CODEOWNERS$/;

function storyExports(file, text) {
	const stem = path.basename(file).replace(/\.stories\.ts$/, '');
	const out = new Map();
	(text ?? '').split('\n').forEach((line, index) => {
		const match = /^export const (\w+)\b/.exec(line);
		if (match) out.set(`${stem}#${match[1]}`, { file, line: index + 1, text: line });
	});
	return out;
}

/**
 * Story exports gone from `apps/ui-stories` (compared by story file name and export, so a moved story
 * is not reported), and docs examples or test pages deleted without a renamed replacement.
 */
export function removedFindings(changes, before, after) {
	const out = [];
	const was = new Map();
	const now = new Map();
	for (const change of changes) {
		if (STORIES.test(change.oldPath ?? ''))
			for (const entry of storyExports(change.oldPath, before(change.oldPath))) was.set(...entry);
		if (STORIES.test(change.path) && change.status !== 'D') {
			for (const entry of storyExports(change.path, after(change.path))) now.set(...entry);
		}
		if (change.status !== 'D') continue;
		if (EXAMPLES.test(change.path)) out.push(finding('example-removed', change.path, 0, change.path, 'deleted'));
		if (TEST_PAGES.test(change.path)) out.push(finding('test-page-removed', change.path, 0, change.path, 'deleted'));
	}
	for (const [key, story] of was) {
		if (!now.has(key)) out.push(finding('story-removed', story.file, story.line, story.text, key, key));
	}
	return out;
}

const digest = (text) => (text === null ? 'deleted' : createHash('sha1').update(text).digest('hex').slice(0, 12));

/**
 * The tool, CODEOWNERS and the agent rules. A change to a file of the tool or to CODEOWNERS is a
 * finding named by the new content's digest, so an approval covers that version only. Lines removed
 * from AGENTS.md or CLAUDE.md are findings; added rules are not. `bootstrap` (the base has no tool
 * yet) lets the change that introduces the tool through.
 */
export function protectedFindings(changes, after, { bootstrap }) {
	const out = [];
	for (const change of changes) {
		const file = change.status === 'D' ? change.oldPath : change.path;
		const tool = [change.path, change.oldPath].some((name) => name?.startsWith(TAMPER_DIR) && name !== APPROVALS);
		if ((tool || CODEOWNERS.test(file)) && !bootstrap) {
			const fingerprint = `${file} ${change.status === 'D' ? 'deleted' : digest(after(file))}`;
			out.push(finding('protected-file', file, 0, fingerprint, change.status, fingerprint));
		}
		if (RULES.test(change.oldPath ?? '')) {
			const moved = new Set(change.added.map(({ text }) => normalize(text)));
			for (const { line, text } of change.removed) {
				if (text.trim() !== '' && !moved.has(normalize(text)))
					out.push(finding('rules-removed', change.oldPath, line, text, 'line removed'));
			}
		}
	}
	return out;
}
