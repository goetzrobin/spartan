import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';
import path from 'node:path';
import { matchesAny, posixPath } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-core-owned"
export const RULE_NAME = 'overlay-core-owned';

type Options = [{ names: string[]; importFrom: string; home: string[] }];

type MessageIds = 'importedElsewhere' | 'declaredElsewhere';

function importedName(specifier: TSESTree.ImportClause | TSESTree.ExportSpecifier): string | undefined {
	switch (specifier.type) {
		case 'ImportSpecifier': {
			return specifier.imported.type === 'Identifier' ? specifier.imported.name : specifier.imported.value;
		}
		case 'ExportSpecifier': {
			return specifier.local.type === 'Identifier' ? specifier.local.name : specifier.local.value;
		}
		case 'ImportDefaultSpecifier':
		case 'ImportNamespaceSpecifier': {
			return undefined;
		}
	}
}

function declaredName(node: TSESTree.Node): TSESTree.Identifier | null {
	switch (node.type) {
		case 'TSTypeAliasDeclaration':
		case 'TSInterfaceDeclaration':
		case 'TSEnumDeclaration': {
			return node.id;
		}
		case 'ClassDeclaration':
		case 'FunctionDeclaration': {
			return node.id;
		}
		default: {
			return null;
		}
	}
}

export const rule = ESLintUtils.RuleCreator(() => __filename)<Options, MessageIds>({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Require building blocks owned by @spartan-ng/brain/core to be imported from core and declared only there',
		},
		schema: [
			{
				type: 'object',
				properties: {
					names: { type: 'array', items: { type: 'string' } },
					importFrom: { type: 'string' },
					home: { type: 'array', items: { type: 'string' } },
				},
				required: ['names', 'importFrom', 'home'],
				additionalProperties: false,
			},
		],
		messages: {
			importedElsewhere: '{{name}} belongs to "{{importFrom}}". Import it from there, not from "{{source}}".',
			declaredElsewhere:
				'{{name}} belongs to "{{importFrom}}". Use that one instead of declaring another {{name}} here.',
		},
	},
	defaultOptions: [{ names: [], importFrom: '@spartan-ng/brain/core', home: [] }],
	create(context, [{ names, importFrom, home }]) {
		const filename = posixPath(context.filename);
		if (names.length === 0 || matchesAny(filename, home)) return {};
		const owned = new Set(names);

		function allowedSource(source: string): boolean {
			if (source === importFrom) return true;
			if (!source.startsWith('.')) return false;
			return matchesAny(posixPath(path.resolve(path.dirname(filename), source)), home);
		}

		function checkSpecifiers(
			source: TSESTree.StringLiteral,
			specifiers: readonly (TSESTree.ImportClause | TSESTree.ExportSpecifier)[],
		): void {
			if (allowedSource(source.value)) return;
			for (const specifier of specifiers) {
				const name = importedName(specifier);
				if (name === undefined || !owned.has(name)) continue;
				context.report({
					node: specifier,
					messageId: 'importedElsewhere',
					data: { name, importFrom, source: source.value },
				});
			}
		}

		function checkDeclaration(node: TSESTree.Node): void {
			const id = declaredName(node);
			if (id === null || !owned.has(id.name)) return;
			context.report({ node: id, messageId: 'declaredElsewhere', data: { name: id.name, importFrom } });
		}

		return {
			ImportDeclaration(node): void {
				checkSpecifiers(node.source, node.specifiers);
			},
			ExportNamedDeclaration(node): void {
				if (node.source !== null) checkSpecifiers(node.source, node.specifiers);
			},
			TSTypeAliasDeclaration: checkDeclaration,
			TSInterfaceDeclaration: checkDeclaration,
			TSEnumDeclaration: checkDeclaration,
			ClassDeclaration: checkDeclaration,
			FunctionDeclaration: checkDeclaration,
		};
	},
});
