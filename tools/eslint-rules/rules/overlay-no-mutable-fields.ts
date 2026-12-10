import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';
import {
	isContainerConstruction,
	isReadonlyAnnotation,
	memberChain,
	propertyName,
	unwrap,
	writtenTarget,
} from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-no-mutable-fields"
export const RULE_NAME = 'overlay-no-mutable-fields';

type Field = TSESTree.PropertyDefinition | TSESTree.AccessorProperty;

function fieldName(node: Field): string | null {
	if (node.key.type === 'Identifier' && !node.computed) return node.key.name;
	if (node.key.type === 'PrivateIdentifier') return `#${node.key.name}`;
	return null;
}

function enclosingClass(node: TSESTree.Node): TSESTree.ClassBody | null {
	let current: TSESTree.Node | undefined = node.parent;
	while (current) {
		if (current.type === 'ClassBody') return current;
		current = current.parent;
	}
	return null;
}

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow mutable instance state: class fields must be readonly and may not hold a mutable container',
		},
		schema: [],
		messages: {
			mutableField:
				'"{{name}}" is a mutable field. State that affects behaviour belongs in the model or in a signal derived from it. Fix: make the field `readonly`.',
			mutableContainer:
				'"{{name}}" holds a mutable {{container}}. Its contents are state outside the model. Fix: keep the data in the model state, or type the field `ReadonlyMap` / `ReadonlySet` / `readonly T[]`.',
			mutatedLiteral:
				'"{{name}}" is readonly but this class changes its contents. Its contents are state outside the model. Fix: move the data of `{{name}}` into the model state.',
		},
	},
	defaultOptions: [],
	create(context) {
		const literalFields = new Map<TSESTree.ClassBody, Map<string, Field>>();
		const written = new Map<TSESTree.ClassBody, Set<string>>();

		function checkField(node: Field): void {
			const name = fieldName(node) ?? context.sourceCode.getText(node.key);
			if (node.type === 'AccessorProperty' || !node.readonly) {
				context.report({ node: node.key, messageId: 'mutableField', data: { name } });
				return;
			}
			if (!node.value) return;
			const value = unwrap(node.value);
			if (isContainerConstruction(value) && !isReadonlyAnnotation(node.typeAnnotation)) {
				const container = ((value as TSESTree.NewExpression).callee as TSESTree.Identifier).name;
				context.report({ node: node.key, messageId: 'mutableContainer', data: { name, container } });
				return;
			}
			if (value.type !== 'ArrayExpression' && value.type !== 'ObjectExpression') return;
			const owner = enclosingClass(node);
			const known = fieldName(node);
			if (!owner || known === null) return;
			if (!literalFields.has(owner)) literalFields.set(owner, new Map());
			literalFields.get(owner)?.set(known, node);
		}

		function recordWrite(node: TSESTree.Node): void {
			const target = writtenTarget(node);
			if (!target) return;
			const { base, members } = memberChain(target);
			const first = members[0];
			if (base.type !== 'ThisExpression' || !first) return;
			const name = propertyName(first);
			const owner = enclosingClass(node);
			if (name === null || !owner) return;
			if (!written.has(owner)) written.set(owner, new Set());
			written.get(owner)?.add(name);
		}

		return {
			PropertyDefinition: checkField,
			AccessorProperty: checkField,
			TSParameterProperty(node) {
				if (node.readonly) return;
				const parameter = node.parameter.type === 'AssignmentPattern' ? node.parameter.left : node.parameter;
				const name = parameter.type === 'Identifier' ? parameter.name : context.sourceCode.getText(parameter);
				context.report({ node: parameter, messageId: 'mutableField', data: { name } });
			},
			AssignmentExpression: recordWrite,
			UpdateExpression: recordWrite,
			UnaryExpression: recordWrite,
			CallExpression: recordWrite,
			'Program:exit'() {
				for (const [owner, fields] of literalFields) {
					for (const [name, field] of fields) {
						if (!written.get(owner)?.has(name)) continue;
						context.report({ node: field.key, messageId: 'mutatedLiteral', data: { name } });
					}
				}
			},
		};
	},
});
