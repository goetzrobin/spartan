import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';
import path from 'node:path';
import { matchesAny, posixPath } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-core-owned"
export const RULE_NAME = 'overlay-core-owned';

type Options = [{ names: string[]; importFrom: string; home: string[]; formerHomes?: string[] }];

type MessageIds = 'importedElsewhere' | 'declaredElsewhere' | 'reachesIntoCore' | 'formerHome';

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
		case 'VariableDeclarator': {
			return node.id.type === 'Identifier' ? node.id : null;
		}
		default: {
			return null;
		}
	}
}

function qualifierHead(name: TSESTree.EntityName): string | null {
	switch (name.type) {
		case 'Identifier': {
			return name.name;
		}
		case 'TSQualifiedName': {
			return qualifierHead(name.left);
		}
		case 'ThisExpression': {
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
					formerHomes: { type: 'array', items: { type: 'string' } },
				},
				required: ['names', 'importFrom', 'home'],
				additionalProperties: false,
			},
		],
		messages: {
			importedElsewhere:
				'{{name}} is imported from "{{source}}". It belongs to "{{importFrom}}", and a second path to it splits one concept in two. Fix: import it from `{{importFrom}}`.',
			declaredElsewhere:
				'{{name}} is declared here. It belongs to "{{importFrom}}", and a second declaration drifts from the first. Fix: delete this declaration and import `{{name}}` from `{{importFrom}}`.',
			reachesIntoCore:
				'"{{source}}" reaches into core by a relative path. A relative path skips the public entry point that core keeps stable. Fix: import from `{{importFrom}}`.',
			formerHome:
				'"{{source}}" is where core-owned building blocks used to live. Those copies are no longer the ones core maintains. Fix: import from `{{importFrom}}`.',
		},
	},
	defaultOptions: [{ names: [], importFrom: '@spartan-ng/brain/core', home: [], formerHomes: [] }],
	create(context, [{ names, importFrom, home, formerHomes = [] }]) {
		const filename = posixPath(context.filename);
		if (matchesAny(filename, home)) return {};
		const owned = new Set(names);

		function resolved(source: string): string {
			return source.startsWith('.') ? posixPath(path.resolve(path.dirname(filename), source)) : source;
		}

		function checkSource(source: TSESTree.StringLiteral): boolean {
			const target = resolved(source.value);
			if (source.value.startsWith('.') && matchesAny(target, home)) {
				context.report({ node: source, messageId: 'reachesIntoCore', data: { source: source.value, importFrom } });
				return false;
			}
			if (matchesAny(target, formerHomes)) {
				context.report({ node: source, messageId: 'formerHome', data: { source: source.value, importFrom } });
				return false;
			}
			return true;
		}

		function checkSpecifiers(
			source: TSESTree.StringLiteral,
			specifiers: readonly (TSESTree.ImportClause | TSESTree.ExportSpecifier)[],
		): void {
			if (!checkSource(source) || source.value === importFrom) return;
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
			ExportAllDeclaration(node): void {
				checkSource(node.source);
			},
			TSImportType(node): void {
				if (!checkSource(node.source) || node.source.value === importFrom || node.qualifier === null) return;
				const name = qualifierHead(node.qualifier);
				if (name === null || !owned.has(name)) return;
				context.report({
					node,
					messageId: 'importedElsewhere',
					data: { name, importFrom, source: node.source.value },
				});
			},
			TSTypeAliasDeclaration: checkDeclaration,
			TSInterfaceDeclaration: checkDeclaration,
			TSEnumDeclaration: checkDeclaration,
			ClassDeclaration: checkDeclaration,
			FunctionDeclaration: checkDeclaration,
			VariableDeclarator: checkDeclaration,
		};
	},
});
