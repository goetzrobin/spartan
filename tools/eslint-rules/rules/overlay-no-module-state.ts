import { ESLintUtils, type TSESLint, type TSESTree } from '@typescript-eslint/utils';
import { isContainerConstruction, isReadonlyAnnotation, memberChain, unwrap, writtenTarget } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-no-module-state"
export const RULE_NAME = 'overlay-no-module-state';

const REACTIVE_FACTORIES = ['signal', 'linkedSignal'];
const REACTIVE_CLASSES = ['Subject', 'BehaviorSubject', 'ReplaySubject', 'AsyncSubject'];

function reactiveContainer(value: TSESTree.Node): string | null {
	if (value.type === 'CallExpression' && value.callee.type === 'Identifier') {
		return REACTIVE_FACTORIES.includes(value.callee.name) ? `${value.callee.name}()` : null;
	}
	if (value.type === 'NewExpression' && value.callee.type === 'Identifier') {
		return REACTIVE_CLASSES.includes(value.callee.name) ? value.callee.name : null;
	}
	return null;
}

function isChainLink(parent: TSESTree.Node, child: TSESTree.Node): boolean {
	if (parent.type === 'MemberExpression') return parent.object === child;
	return parent.type === 'TSNonNullExpression' || parent.type === 'TSAsExpression' || parent.type === 'ChainExpression';
}

function isMutated(variable: TSESLint.Scope.Variable): boolean {
	return variable.references.some((reference) => {
		let node: TSESTree.Node = reference.identifier;
		while (node.parent) {
			const target = writtenTarget(node.parent);
			if (target && memberChain(target).base === reference.identifier) return true;
			if (!isChainLink(node.parent, node)) return false;
			node = node.parent;
		}
		return false;
	});
}

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow module-level mutable state: let/var, Map/Set/WeakMap/WeakSet, signals, subjects, and literals that are mutated',
		},
		schema: [],
		messages: {
			moduleLet:
				'"{{name}}" is a module-level {{kind}}. Module state outlives every component and is shared between them. Fix: move `{{name}}` into the model state.',
			moduleContainer:
				'"{{name}}" is a module-level {{container}}. Module state outlives every component and is shared between them. Fix: move it into the model state, or type a constant lookup `ReadonlyMap` / `ReadonlySet`.',
			mutatedLiteral:
				'"{{name}}" is a module-level literal that this file changes. Module state outlives every component and is shared between them. Fix: move `{{name}}` into the model state.',
		},
	},
	defaultOptions: [],
	create(context) {
		function check(node: TSESTree.VariableDeclaration): void {
			const variables = context.sourceCode.getDeclaredVariables(node);
			if (node.kind !== 'const') {
				for (const variable of variables) {
					const identifier = variable.identifiers[0];
					if (!identifier) continue;
					context.report({
						node: identifier,
						messageId: 'moduleLet',
						data: { name: variable.name, kind: node.kind },
					});
				}
				return;
			}
			for (const declarator of node.declarations) {
				if (!declarator.init || declarator.id.type !== 'Identifier') continue;
				const name = declarator.id.name;
				const value = unwrap(declarator.init);
				if (isContainerConstruction(value)) {
					if (isReadonlyAnnotation(declarator.id.typeAnnotation)) continue;
					const container = ((value as TSESTree.NewExpression).callee as TSESTree.Identifier).name;
					context.report({ node: declarator.id, messageId: 'moduleContainer', data: { name, container } });
					continue;
				}
				const reactive = reactiveContainer(value);
				if (reactive !== null) {
					context.report({
						node: declarator.id,
						messageId: 'moduleContainer',
						data: { name, container: reactive },
					});
					continue;
				}
				if (value.type !== 'ArrayExpression' && value.type !== 'ObjectExpression') continue;
				const variable = variables.find((candidate) => candidate.name === name);
				if (variable && isMutated(variable)) {
					context.report({ node: declarator.id, messageId: 'mutatedLiteral', data: { name } });
				}
			}
		}

		return {
			'Program > VariableDeclaration': check,
			'Program > ExportNamedDeclaration > VariableDeclaration': check,
		};
	},
});
