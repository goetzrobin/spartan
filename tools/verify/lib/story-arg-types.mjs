import path from 'node:path';
import ts from 'typescript';

const STORIES_TSCONFIG = 'apps/ui-stories/tsconfig.json';

/**
 * What the URL can set an arg to, read from the arg's type in the story with the TypeScript checker:
 * `{ kind: 'text' | 'boolean' | 'number' }`, `{ kind: 'enum', values }` for a union of literals, or
 * null when no text in a URL can be a value of the type (objects, functions, ...). `undefined` and
 * `null` in the type set `optional` and `nullable`. A result of `undefined` means the checker does
 * not know the type (an untyped story, `unknown`); the generator then goes by the arg's default.
 */
export function createStoryArgTypes(root) {
	let checker;
	let program;
	const load = () => {
		if (program) return;
		const parsed = ts.getParsedCommandLineOfConfigFile(
			path.join(root, STORIES_TSCONFIG),
			{},
			{
				...ts.sys,
				onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
					throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
				},
			},
		);
		program = ts.createProgram({ rootNames: parsed.fileNames, options: parsed.options });
		checker = program.getTypeChecker();
	};

	return (sourcePath) => {
		load();
		const source = program.getSourceFile(path.join(root, sourcePath));
		if (!source) return () => undefined;
		const owners = new Map();
		for (const statement of source.statements) {
			if (ts.isExportAssignment(statement)) owners.set('default', statement.expression);
			if (ts.isVariableStatement(statement)) {
				for (const declaration of statement.declarationList.declarations) {
					if (ts.isIdentifier(declaration.name)) owners.set(declaration.name.text, declaration.name);
				}
			}
		}
		return (owner, key, defaultKind) => {
			const node = owners.get(owner);
			if (!node) return undefined;
			const type = argType(checker, checker.getTypeAtLocation(node), key);
			return type === undefined ? undefined : describeArgType(checker, type, defaultKind);
		};
	};
}

/** The declared type of `args[key]` in a `Story<T>` or `StoryMeta<T>`, without `Partial`'s `undefined`. */
function argType(checker, storyType, key) {
	const args = storyType.getProperty('args');
	if (!args) return undefined;
	const partial = checker.getNonNullableType(checker.getTypeOfSymbol(args));
	const base = partial.aliasSymbol?.name === 'Partial' ? partial.aliasTypeArguments?.[0] : undefined;
	const property = base && checker.getPropertyOfType(base, key);
	return property ? checker.getTypeOfSymbol(property) : undefined;
}

function describeArgType(checker, type, defaultKind) {
	const parts = type.isUnion() ? type.types : [type];
	const has = (flag) => parts.some((part) => (part.flags & flag) !== 0);
	if (has(ts.TypeFlags.Any | ts.TypeFlags.Unknown)) return undefined;
	const optional = has(ts.TypeFlags.Undefined | ts.TypeFlags.Void);
	const nullable = has(ts.TypeFlags.Null);
	const values = parts.filter(
		(part) => (part.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Void | ts.TypeFlags.Null)) === 0,
	);

	const strings = values.filter((part) => part.flags & ts.TypeFlags.StringLike);
	const numbers = values.filter((part) => part.flags & ts.TypeFlags.NumberLike);
	const booleans = values.filter((part) => part.flags & ts.TypeFlags.BooleanLike);
	const kinds = {
		string: strings.length === 0 ? null : stringKind(strings),
		number: numbers.length === 0 ? null : numberKind(numbers),
		boolean: booleans.length === 0 ? null : booleanKind(booleans),
	};
	// With no literal default to go by, a type like NumberInput (`string | number`) is read as its
	// narrowest kind: what the input takes before its transform.
	const chosen = defaultKind ? kinds[defaultKind] : (kinds.boolean ?? kinds.number ?? kinds.string);
	return chosen ? { ...chosen, optional, nullable } : null;

	function stringKind(list) {
		if (list.some((part) => part.flags & ts.TypeFlags.String)) return { kind: 'text' };
		if (list.every((part) => part.isStringLiteral())) return { kind: 'enum', values: list.map((part) => part.value) };
		return null;
	}
	function numberKind(list) {
		if (list.some((part) => part.flags & ts.TypeFlags.Number)) return { kind: 'number' };
		if (list.every((part) => part.isNumberLiteral())) return { kind: 'enum', values: list.map((part) => part.value) };
		return null;
	}
	function booleanKind(list) {
		const names = new Set(list.map((part) => checker.typeToString(part)));
		return list.some((part) => part.flags & ts.TypeFlags.Boolean) || (names.has('true') && names.has('false'))
			? { kind: 'boolean' }
			: null;
	}
}
