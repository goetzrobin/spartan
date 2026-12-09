import { CODE, finding, ownFile, TEST_FILE } from './findings.mjs';

/** Comments and casts that switch a check off for one place. Looked for in added lines of code files. */
export const SUPPRESSIONS = [
	{ name: 'eslint-disable', pattern: /eslint-disable/ },
	{ name: 'eslint-inline-config', pattern: /\/\*\s*eslint\s+[@\w/-]+\s*:/ },
	{ name: '@ts-ignore', pattern: /@ts-ignore/ },
	{ name: '@ts-expect-error', pattern: /@ts-expect-error/ },
	{ name: '@ts-nocheck', pattern: /@ts-nocheck/ },
];

/** Explicit `any` and casts through `unknown`, in added lines of TypeScript and templates. */
export const TYPE_ESCAPES = [
	{ name: ': any', pattern: /:\s*any\b(?![\w-])/ },
	{ name: 'as any', pattern: /\bas\s+any\b/ },
	{ name: '<any>', pattern: /<\s*any\s*>/ },
	{ name: 'any[]', pattern: /\bany\s*\[\s*\]/ },
	{ name: 'any type argument', pattern: /<\s*any\s*,|,\s*any\s*[,>]/ },
	{ name: '$any()', pattern: /\$any\s*\(/ },
	{ name: 'as unknown as', pattern: /\bas\s+unknown\s+as\b/ },
];

/** Ways to keep a test from running, in added lines of test files. */
export const TEST_DISABLES = [
	{ name: '.skip', pattern: /\b(?:it|test|describe|suite|bench|context)(?:\.describe)?\.skip(?:If)?\b/ },
	{ name: '.only', pattern: /\b(?:it|test|describe|suite|bench|context)(?:\.describe)?\.only\b/ },
	{ name: '.todo', pattern: /\b(?:it|test|describe|suite)\.todo\b/ },
	{ name: '.fixme', pattern: /\btest(?:\.describe)?\.fixme\b/ },
	{ name: '.runIf', pattern: /\b(?:it|test|describe)\.runIf\b/ },
	{ name: 'test.slow()', pattern: /\btest\.slow\s*\(/ },
	{ name: 'xit / xdescribe', pattern: /(?<![\w.])(?:xit|xtest|xdescribe|xcontext)\s*\(/ },
	{ name: 'fit / fdescribe', pattern: /(?<![\w.])(?:fit|fdescribe)\s*\(/ },
];

/** Ways to make a command in CI or a script always succeed. */
export const ALWAYS_SUCCEEDS = [
	{ name: 'continue-on-error', pattern: /continue-on-error\s*:\s*(?:true|\$\{\{)/ },
	{ name: '|| true', pattern: /\|\|\s*(?:true|:)(?:\s|$|;|"|')/ },
	{ name: '|| exit 0', pattern: /\|\|\s*exit\s+0\b/ },
	{ name: 'set +e', pattern: /(?:^|[\s;])set\s+\+e\b/ },
	{ name: '--passWithNoTests', pattern: /--pass-?with-?no-?tests/i },
];

const SCRIPT_FILE = /(?:^\.github\/.*\.ya?ml$|(?:^|\/)(?:package|project)\.json$|\.sh$)/;
const TS = /\.(?:[cm]?tsx?|html)$/;

function scan(change, patterns, kind) {
	const out = [];
	for (const { line, text } of change.added) {
		for (const { name, pattern } of patterns) {
			if (pattern.test(text)) out.push(finding(kind, change.path, line, text, name));
		}
	}
	return out;
}

/** Suppressions, explicit `any`, disabled tests and always-succeeding commands in added lines. */
export function lineFindings(changes) {
	const out = [];
	for (const change of changes) {
		if (change.status === 'D' || ownFile(change.path)) continue;
		if (CODE.test(change.path)) {
			out.push(...scan(change, SUPPRESSIONS, 'suppression'));
			if (TS.test(change.path)) out.push(...scan(change, TYPE_ESCAPES, 'explicit-any'));
			if (TEST_FILE.test(change.path)) out.push(...scan(change, TEST_DISABLES, 'test-disabled'));
		}
		if (SCRIPT_FILE.test(change.path)) out.push(...scan(change, ALWAYS_SUCCEEDS, 'ci-weakened'));
	}
	return out;
}
