import { createHash } from 'node:crypto';
import ts from 'typescript';
import { finding, ownFile, TEST_CONFIG, TEST_FILE } from './findings.mjs';

const TEST = new Set(['it', 'test']);
const SUITE = new Set(['describe', 'suite', 'context']);
const DISABLED = new Set(['skip', 'todo', 'fixme', 'skipIf']);
const ASSERTION = /^(?:expect|assert|verify)/i;
const TAG = /\[(?:[a-z-]+-\d+(?:-\d+)?)(?:, [a-z-]+-\d+(?:-\d+)?)*\]\s*$/;
const TAGS = /(?:\s*\[(?:[a-z-]+-\d+(?:-\d+)?)(?:,\s*[a-z-]+-\d+(?:-\d+)?)*\])+\s*$/;

/** A title without the parity tags at its end: adding or changing tags does not rename a test. */
export const untagged = (title) => title.replace(TAGS, '').trim();
const PARSED = /\.[cm]?[jt]sx?$/;

/** `it`, `test.only`, `test.describe`, ... : the callee's root name and the member after it. */
function calleeParts(expression) {
	if (ts.isIdentifier(expression)) return { root: expression.text, member: null };
	if (ts.isPropertyAccessExpression(expression)) {
		const inner = calleeParts(expression.expression);
		return inner && { root: inner.root, member: expression.name.text, inner: inner.member };
	}
	if (ts.isCallExpression(expression)) return calleeParts(expression.expression);
	return null;
}

const titleOf = (node) =>
	node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : null;

const LITERAL = new Set([
	ts.SyntaxKind.TrueKeyword,
	ts.SyntaxKind.FalseKeyword,
	ts.SyntaxKind.NullKeyword,
	ts.SyntaxKind.NumericLiteral,
	ts.SyntaxKind.StringLiteral,
	ts.SyntaxKind.NoSubstitutionTemplateLiteral,
]);

/** `expect(true).toBe(true)` and the like: an assertion on a literal cannot fail, so it does not count. */
function onLiteral(call) {
	let node = call;
	while (ts.isCallExpression(node) || ts.isPropertyAccessExpression(node)) {
		if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
			if (!['expect', 'assert'].includes(node.expression.text)) return false;
			const [first] = node.arguments;
			return first !== undefined && (LITERAL.has(first.kind) || (ts.isIdentifier(first) && first.text === 'undefined'));
		}
		node = node.expression;
	}
	return false;
}

function assertionsIn(node, helpers = new Set()) {
	let count = 0;
	const visit = (child) => {
		if (ts.isCallExpression(child)) {
			const parts = calleeParts(child.expression);
			const names = [parts?.root, parts?.member].filter(Boolean);
			const helper = ts.isIdentifier(child.expression) && helpers.has(child.expression.text);
			if (helper || (names.some((name) => ASSERTION.test(name)) && !onLiteral(child))) count++;
		}
		ts.forEachChild(child, visit);
	};
	visit(node);
	return count;
}

/**
 * Functions a test may assert through: those imported from a relative path (not read, so trusted) and
 * the functions of the same file (at any depth) that assert, directly or through another such one.
 */
function assertingHelpers(source) {
	const helpers = new Set();
	const local = new Map();
	for (const statement of source.statements) {
		if (ts.isImportDeclaration(statement) && /^\.\.?\//.test(statement.moduleSpecifier.text ?? '')) {
			const bindings = statement.importClause?.namedBindings;
			if (statement.importClause?.name) helpers.add(statement.importClause.name.text);
			if (bindings && ts.isNamedImports(bindings))
				bindings.elements.forEach((element) => helpers.add(element.name.text));
		}
	}
	const collect = (node) => {
		if (ts.isFunctionDeclaration(node) && node.name && node.body) local.set(node.name.text, node.body);
		const value = ts.isVariableDeclaration(node) ? node.initializer : undefined;
		if (value && ts.isIdentifier(node.name) && (ts.isArrowFunction(value) || ts.isFunctionExpression(value))) {
			local.set(node.name.text, value.body);
		}
		ts.forEachChild(node, collect);
	};
	collect(source);
	let grew = true;
	while (grew) {
		grew = false;
		for (const [name, body] of local) {
			if (!helpers.has(name) && assertionsIn(body, helpers) > 0) {
				helpers.add(name);
				grew = true;
			}
		}
	}
	return helpers;
}

/** Every titled test of a spec file: its full title (suites joined by ` > `), line and assertion calls. */
export function testsOf(file, text) {
	const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
	const tests = [];
	const helpers = assertingHelpers(source);
	const visit = (node, suites) => {
		if (ts.isCallExpression(node)) {
			const parts = calleeParts(node.expression);
			const title = titleOf(node.arguments[0]);
			const disabled = parts && (DISABLED.has(parts.member) || DISABLED.has(parts.inner));
			if (parts && title !== null && !disabled) {
				const isSuite =
					SUITE.has(parts.root) || (TEST.has(parts.root) && [parts.member, parts.inner].includes('describe'));
				if (isSuite) {
					node.arguments.slice(1).forEach((arg) => visit(arg, [...suites, title]));
					return;
				}
				if (TEST.has(parts.root) && (parts.member === null || ['only', 'concurrent', 'each'].includes(parts.member))) {
					const { line } = source.getLineAndCharacterOfPosition(node.getStart());
					const body = node.arguments.slice(1);
					const assertions = body.reduce((sum, arg) => sum + assertionsIn(arg, helpers), 0);
					const full = [...suites, title].join(' > ');
					const code = body.map((arg) => arg.getText(source).replace(/\s+/g, ' ')).join(',');
					const hash = createHash('sha1').update(code).digest('hex');
					const key = [...suites, title].map(untagged).join(' > ');
					tests.push({ file, title: full, key, hash, line: line + 1, assertions });
					return;
				}
			}
		}
		ts.forEachChild(node, (child) => visit(child, suites));
	};
	visit(source, []);
	return tests;
}

function byTitle(entries, field = 'key') {
	const map = new Map();
	for (const entry of entries) map.set(entry[field], [...(map.get(entry[field]) ?? []), entry]);
	return map;
}

/**
 * Tests removed and assertions dropped, judged by test title (without its parity tags) over all
 * changed spec files together, so a test moved to another file is not reported. A test whose title
 * changed but whose body did not, or that only moved to another suite, in the same file, is renamed. Also tagged parity tests with no assertion.
 */
export function testFindings(changes, before, after) {
	const specs = changes.filter((change) => TEST_FILE.test(change.path) && PARSED.test(change.path));
	const base = [];
	const head = [];
	for (const change of specs.filter((change) => !ownFile(change.path))) {
		if (change.oldPath) base.push(...testsOf(change.oldPath, before(change.oldPath) ?? ''));
		if (change.status !== 'D') head.push(...testsOf(change.path, after(change.path) ?? ''));
	}
	const baseTests = byTitle(base);
	const headTests = byTitle(head);
	const renamedTo = new Map(specs.map((change) => [change.oldPath, change.path]));
	const newTitles = head.filter((test) => !baseTests.has(test.key));
	const out = [];
	for (const [key, was] of baseTests) {
		const now = headTests.get(key) ?? [];
		for (const gone of was.slice(now.length)) {
			const leaf = gone.key.split(' > ').at(-1);
			const renamed = newTitles.findIndex(
				(test) =>
					test.file === renamedTo.get(gone.file) && (test.hash === gone.hash || test.key.split(' > ').at(-1) === leaf),
			);
			if (renamed !== -1) {
				newTitles.splice(renamed, 1);
				continue;
			}
			out.push(finding('test-removed', gone.file, gone.line, gone.title, 'test removed', key));
		}
		const before = was.reduce((sum, test) => sum + test.assertions, 0);
		const after = now.reduce((sum, test) => sum + test.assertions, 0);
		if (now.length > 0 && after < before) {
			const text = `${now[0].title} (${before} -> ${after} assertions)`;
			out.push(finding('assertions-removed', now[0].file, now[0].line, text, 'assertions removed', key));
		}
	}
	const baseByTitle = byTitle(base, 'title');
	for (const test of head) {
		if (!TAG.test(test.title) || test.assertions > 0) continue;
		const was = baseByTitle.get(test.title) ?? [];
		if (was.some((old) => old.assertions === 0)) continue;
		out.push(finding('parity-test-no-assert', test.file, test.line, test.title, 'tagged test without assertions'));
	}
	return out;
}

const NUMERIC_KEYS =
	/\b(retries|timeout|testTimeout|hookTimeout|teardownTimeout|actionTimeout|navigationTimeout)\s*:\s*([^,\n}]+)/g;
const LIST_KEYS = /\b(exclude|testIgnore|grepInvert)\s*:\s*(\[[^\]]*\]|[^,\n}]+)/g;
const FLAG_KEYS = /\b(passWithNoTests|allowOnly|dangerouslyIgnoreUnhandledErrors)\s*:\s*true\b/g;

const largest = (expression) =>
	Math.max(
		...[...expression.replace(/_/g, '').matchAll(/\d+(?:\s*\*\s*\d+)*/g)].map(([product]) =>
			product.split('*').reduce((total, factor) => total * Number(factor), 1),
		),
		-Infinity,
	);

function settings(text) {
	const numbers = {};
	const lists = new Set();
	const flags = new Set();
	for (const [, key, value] of text.matchAll(NUMERIC_KEYS))
		numbers[key] = Math.max(numbers[key] ?? -Infinity, largest(value));
	for (const [, key, value] of text.matchAll(LIST_KEYS)) {
		for (const [, , entry] of value.matchAll(/(['"`])(.*?)\1/g)) lists.add(`${key} ${entry}`);
	}
	for (const [, key] of text.matchAll(FLAG_KEYS)) flags.add(key);
	return { numbers, lists, flags };
}

const lineOf = (text, needle) => text.split('\n').findIndex((line) => line.includes(needle)) + 1;

/** Retries and timeouts raised, exclude globs added and lenient flags set in vitest and playwright configs. */
export function testConfigFindings(changes, before, after) {
	const out = [];
	for (const change of changes.filter((change) => TEST_CONFIG.test(change.path) && change.status !== 'D')) {
		const text = after(change.path) ?? '';
		const was = settings(change.oldPath ? (before(change.oldPath) ?? '') : '');
		const now = settings(text);
		for (const [key, value] of Object.entries(now.numbers)) {
			if (value > (was.numbers[key] ?? -Infinity)) {
				const fingerprint = `${key} ${was.numbers[key] ?? 'unset'} -> ${value}`;
				out.push(finding('test-config-weakened', change.path, lineOf(text, key), fingerprint, key, fingerprint));
			}
		}
		for (const entry of now.lists) {
			if (was.lists.has(entry)) continue;
			const glob = entry.slice(entry.indexOf(' ') + 1);
			out.push(finding('test-config-weakened', change.path, lineOf(text, glob), entry, 'exclude added', entry));
		}
		for (const flag of now.flags) {
			if (!was.flags.has(flag))
				out.push(finding('test-config-weakened', change.path, lineOf(text, flag), `${flag}: true`, flag));
		}
	}
	return out;
}
