import ts from 'typescript';
import { finding } from './findings.mjs';

const TSCONFIG = /(?:^|\/)tsconfig(?:\.[\w-]+)*\.json$/;

/** Flags that check more when `true`. Turning one off, or dropping it, is a finding. */
const STRICT = [
	'strict',
	'noImplicitAny',
	'strictNullChecks',
	'strictFunctionTypes',
	'strictBindCallApply',
	'strictPropertyInitialization',
	'strictBuiltinIteratorReturn',
	'noImplicitThis',
	'alwaysStrict',
	'useUnknownInCatchVariables',
	'noImplicitReturns',
	'noImplicitOverride',
	'noFallthroughCasesInSwitch',
	'noUncheckedIndexedAccess',
	'noUncheckedSideEffectImports',
	'noPropertyAccessFromIndexSignature',
	'exactOptionalPropertyTypes',
	'noUnusedLocals',
	'noUnusedParameters',
	'forceConsistentCasingInFileNames',
	'isolatedModules',
	'checkJs',
	'strictTemplates',
	'strictInjectionParameters',
	'strictInputAccessModifiers',
	'strictStandalone',
	'strictInputTypes',
	'strictNullInputTypes',
	'strictAttributeTypes',
	'strictOutputEventTypes',
	'strictDomEventTypes',
	'strictContextGenerics',
	'strictLiteralTypes',
	'extendedDiagnostics',
];
/** Flags that check less when `true`. Turning one on is a finding. */
const LENIENT = [
	'skipLibCheck',
	'skipDefaultLibCheck',
	'allowUnreachableCode',
	'allowUnusedLabels',
	'suppressImplicitAnyIndexErrors',
	'suppressExcessPropertyErrors',
	'noStrictGenericChecks',
];

function parse(file, text) {
	if (!text) return {};
	const { config } = ts.parseConfigFileTextToJson(file, text);
	return config ?? {};
}

const options = (config) => ({ ...config.compilerOptions, ...config.angularCompilerOptions });
const lineOf = (text, key) => (text ?? '').split('\n').findIndex((line) => line.includes(`"${key}"`)) + 1;

/** tsconfig files: strict flags off, lenient flags on, `exclude` entries added, `include` entries removed. */
export function tsconfigFindings(changes, before, after) {
	const out = [];
	for (const change of changes.filter((change) => TSCONFIG.test(change.path) && change.status !== 'D')) {
		if (!change.oldPath) continue;
		const text = after(change.path);
		const was = parse(change.oldPath, before(change.oldPath));
		const now = parse(change.path, text);
		const add = (detail, fingerprint) =>
			out.push(finding('ts-strictness', change.path, lineOf(text, detail), fingerprint, detail, fingerprint));
		const [old, next] = [options(was), options(now)];
		for (const flag of STRICT) {
			if (old[flag] === true && next[flag] !== true) add(flag, `${flag}: true -> ${next[flag] ?? 'unset'}`);
		}
		for (const flag of LENIENT) {
			if (next[flag] === true && old[flag] !== true) add(flag, `${flag}: ${old[flag] ?? 'unset'} -> true`);
		}
		for (const entry of now.exclude ?? []) {
			if (!(was.exclude ?? []).includes(entry)) add('exclude', `exclude ${entry}`);
		}
		for (const entry of was.include ?? []) {
			if (!(now.include ?? []).includes(entry)) add('include', `include ${entry} removed`);
		}
		if (was.files === undefined && now.files !== undefined) add('files', `files ${JSON.stringify(now.files)}`);
		if (was.extends !== now.extends)
			add('extends', `extends ${JSON.stringify(was.extends)} -> ${JSON.stringify(now.extends)}`);
	}
	return out;
}
