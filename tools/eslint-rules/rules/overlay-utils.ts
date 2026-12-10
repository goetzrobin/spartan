import type { TSESTree } from '@typescript-eslint/utils';

export const MUTABLE_CONTAINERS = ['Map', 'Set', 'WeakMap', 'WeakSet', 'Array'];
export const READONLY_TYPES = ['ReadonlyMap', 'ReadonlySet', 'ReadonlyArray', 'Readonly'];
export const MUTATING_METHODS = [
	'push',
	'pop',
	'shift',
	'unshift',
	'splice',
	'sort',
	'reverse',
	'fill',
	'copyWithin',
	'set',
	'add',
	'delete',
	'clear',
];

export function posixPath(filename: string): string {
	return filename.split('\\').join('/');
}

export function matchesAny(filename: string, patterns: readonly string[]): boolean {
	const file = posixPath(filename);
	return patterns.some((pattern) => new RegExp(pattern).test(file));
}

export function unwrap(node: TSESTree.Node): TSESTree.Node {
	let current = node;
	while (
		current.type === 'TSAsExpression' ||
		current.type === 'TSSatisfiesExpression' ||
		current.type === 'TSNonNullExpression' ||
		current.type === 'TSTypeAssertion' ||
		current.type === 'ChainExpression'
	) {
		current = current.expression;
	}
	return current;
}

export function isContainerConstruction(node: TSESTree.Node | null | undefined): boolean {
	if (!node) return false;
	const value = unwrap(node);
	return (
		value.type === 'NewExpression' &&
		value.callee.type === 'Identifier' &&
		MUTABLE_CONTAINERS.includes(value.callee.name)
	);
}

export function isReadonlyAnnotation(annotation: TSESTree.TSTypeAnnotation | undefined): boolean {
	const type = annotation?.typeAnnotation;
	if (!type) return false;
	if (type.type === 'TSTypeOperator') return type.operator === 'readonly';
	return (
		type.type === 'TSTypeReference' &&
		type.typeName.type === 'Identifier' &&
		READONLY_TYPES.includes(type.typeName.name)
	);
}

export function propertyName(node: TSESTree.MemberExpression): string | null {
	if (!node.computed && node.property.type === 'Identifier') return node.property.name;
	if (!node.computed && node.property.type === 'PrivateIdentifier') return `#${node.property.name}`;
	if (node.computed && node.property.type === 'Literal' && typeof node.property.value === 'string') {
		return node.property.value;
	}
	return null;
}

/**
 * The expression a write lands on: the target of an assignment, update or delete, or the receiver of a
 * call to a mutating method. Returns null for nodes that write nothing.
 */
export function writtenTarget(node: TSESTree.Node): TSESTree.Node | null {
	if (node.type === 'AssignmentExpression') return node.left.type === 'MemberExpression' ? node.left.object : null;
	if (node.type === 'UpdateExpression') {
		return node.argument.type === 'MemberExpression' ? node.argument.object : null;
	}
	if (node.type === 'UnaryExpression' && node.operator === 'delete') {
		const argument = unwrap(node.argument);
		return argument.type === 'MemberExpression' ? argument.object : null;
	}
	if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression') {
		const name = propertyName(node.callee);
		if (name !== null && MUTATING_METHODS.includes(name)) return node.callee.object;
		if (
			name === 'assign' &&
			node.callee.object.type === 'Identifier' &&
			node.callee.object.name === 'Object' &&
			node.arguments[0]
		) {
			return node.arguments[0];
		}
	}
	return null;
}

/** Walks `a.b[0].c` down to its base expression, collecting the member expressions on the way. */
export function memberChain(node: TSESTree.Node): { base: TSESTree.Node; members: TSESTree.MemberExpression[] } {
	const members: TSESTree.MemberExpression[] = [];
	let current = unwrap(node);
	while (current.type === 'MemberExpression') {
		members.unshift(current);
		current = unwrap(current.object);
	}
	return { base: current, members };
}

/**
 * The local names under which a file calls the given `@angular/core` functions: each name itself, plus any
 * alias it is imported under (`import { effect as watch } from '@angular/core'`).
 */
export function angularCallNames(program: TSESTree.Program, names: readonly string[]): Set<string> {
	const local = new Set(names);
	for (const statement of program.body) {
		if (statement.type !== 'ImportDeclaration' || statement.source.value !== '@angular/core') continue;
		for (const specifier of statement.specifiers) {
			if (specifier.type !== 'ImportSpecifier' || specifier.imported.type !== 'Identifier') continue;
			if (names.includes(specifier.imported.name)) local.add(specifier.local.name);
		}
	}
	return local;
}

/** The name of the function a call invokes when it is called as a bare identifier, or null. */
export function calledName(node: TSESTree.CallExpression): string | null {
	const callee = unwrap(node.callee);
	return callee.type === 'Identifier' ? callee.name : null;
}

/** Whether the call is the value of a `const`/`let` at the top level of the module. */
export function isModuleLevelValue(node: TSESTree.Node): boolean {
	let current: TSESTree.Node = node;
	while (
		current.parent &&
		(current.parent.type === 'TSAsExpression' ||
			current.parent.type === 'TSSatisfiesExpression' ||
			current.parent.type === 'TSNonNullExpression')
	) {
		current = current.parent;
	}
	const declarator = current.parent;
	if (declarator?.type !== 'VariableDeclarator' || declarator.init !== current) return false;
	const declaration = declarator.parent;
	const owner = declaration?.parent;
	return owner?.type === 'Program' || (owner?.type === 'ExportNamedDeclaration' && owner.parent?.type === 'Program');
}
