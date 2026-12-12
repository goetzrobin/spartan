/**
 * Keeps every file in apps/ui-stories/stories in the one shape that
 * tools/verify/story-to-test-pages.mjs reads:
 *
 *   export default defineStories({ title: 'Code Block', imports: [...] });   // in code-block.stories.ts
 *   export const WithHeader: Story<HlmCodeBlock> = { args: {...}, render: (args) => ({ props, template }) };
 *
 * The file name is the title's id, and each story's id (its test page route) is its export name in
 * kebab case, so there is no `name` to drift from either. Helpers stay in the file without `export`.
 */
import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';
import * as path from 'node:path';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-story-format"
export const RULE_NAME = 'story-format';

const META_KEYS = ['title', 'component', 'args', 'imports', 'providers', 'routeProviders', 'render'];
const STORY_KEYS = ['args', 'imports', 'providers', 'routeProviders', 'render', 'notes'];
const NOTES_KEYS = ['try', 'expect'];
const RENDER_KEYS = ['props', 'template'];
const KEY_HINTS: Record<string, string> = {
	name: 'the id comes from the export name',
	decorators: 'use imports, providers and routeProviders',
	parameters: 'nothing reads it',
	tags: 'nothing reads it',
	argTypes: 'nothing reads it',
	play: 'interactions belong in the Playwright test',
	moduleMetadata: 'put imports and providers on the story',
};

/** Same ids as tools/verify/lib/story-ids.mjs. */
export function startCase(exportName: string): string {
	return exportName
		.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
		.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
		.replace(/([a-zA-Z])([0-9])/g, '$1 $2')
		.replace(/([0-9])([a-zA-Z])/g, '$1 $2')
		.replace(/[_-]+/g, ' ')
		.trim();
}

export function sanitize(text: string): string {
	return text
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

type Messages =
	| 'defaultExport'
	| 'noStories'
	| 'onlyStoryExports'
	| 'storyShape'
	| 'storyName'
	| 'duplicateId'
	| 'unknownKey'
	| 'titleLiteral'
	| 'titleMatchesFile'
	| 'renderShape'
	| 'renderKey'
	| 'templateString'
	| 'storybookImport'
	| 'notesShape';

function keyName(property: TSESTree.ObjectLiteralElement): string | undefined {
	if (property.type !== 'Property' || property.computed) return undefined;
	if (property.key.type === 'Identifier') return property.key.name;
	if (property.key.type === 'Literal' && typeof property.key.value === 'string') return property.key.value;
	return undefined;
}

function unwrap(node: TSESTree.Expression): TSESTree.Expression {
	let current = node;
	while (current.type === 'TSAsExpression' || current.type === 'TSSatisfiesExpression') current = current.expression;
	return current;
}

export const rule = ESLintUtils.RuleCreator(() => __filename)<[], Messages>({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description: 'Enforce the one story file shape that the test page generator reads',
		},
		schema: [],
		messages: {
			defaultExport:
				'The story file has no single default export of an object literal. The test page generator reads only that shape. Fix: write one `export default defineStories({ ... })` with an object literal.',
			noStories:
				'The story file exports no story. A story file without stories generates no test page. Fix: add a story such as `export const Default: Story<T> = { ... }`.',
			onlyStoryExports:
				'The story file exports something that is not a story. The test page generator reads every export as a story. Fix: drop `export` from the helper, or move it to a library.',
			storyShape:
				'This story is not one `export const` statement with a type. The test page generator reads only that shape. Fix: write `export const Name: Story<T> = { ... }`, one per statement.',
			storyName:
				'Story `{{name}}` is not PascalCase. Its id `{{id}}` comes from the name. Fix: rename it in PascalCase, such as `MyStory`.',
			duplicateId:
				'Story `{{name}}` has the same id `{{id}}` as `{{other}}`. Two stories with one id generate one test page. Fix: rename `{{name}}`.',
			unknownKey:
				'`{{key}}` is not part of the story format ({{hint}}). The test page generator would drop it. Fix: use only the allowed keys `{{allowed}}`.',
			titleLiteral:
				"The title is not a string literal. The test page generator reads the title without running the file. Fix: write the title as a string literal, such as `title: 'Popover'`.",
			titleMatchesFile:
				'The title `{{title}}` does not match the file name. Its id `{{id}}` names the file. Fix: rename the file to `{{id}}.stories.ts`.',
			renderShape:
				'`render` is not an inline function that returns an object literal. The test page generator reads `props` and `template` without running it. Fix: write `render: (args) => ({ props, template })`.',
			renderKey:
				'`render` returns `{{key}}`. The test page generator copies only `props` and `template`. Fix: remove `{{key}}` from the returned object.',
			templateString:
				'The template is not a string or a template literal. The test page generator copies the template as text. Fix: write `template` as a string literal or a template literal.',
			storybookImport:
				"The story types are imported from Storybook. The test page generator reads the repo's own story types. Fix: import them from `../src/story`.",
			notesShape:
				"`notes` is not an object of string literals. The test page generator copies the notes as text. Fix: write `notes: { try: '...', expect: '...' }` with string literals.",
		},
	},
	defaultOptions: [],
	create(context) {
		const stories = new Map<string, string>();
		let defaultExports = 0;

		const checkKeys = (object: TSESTree.ObjectExpression, allowed: string[]) => {
			for (const property of object.properties) {
				const key = keyName(property);
				if (key && allowed.includes(key)) continue;
				context.report({
					node: property,
					messageId: 'unknownKey',
					data: {
						key: key ?? context.sourceCode.getText(property).slice(0, 30),
						hint: (key && KEY_HINTS[key]) ?? 'only plain `key: value` members',
						allowed: allowed.join(', '),
					},
				});
			}
		};

		const checkRender = (object: TSESTree.ObjectExpression) => {
			const render = object.properties.find((property) => keyName(property) === 'render');
			if (!render || render.type !== 'Property') return;
			const fn = render.value;
			if (fn.type !== 'ArrowFunctionExpression' && fn.type !== 'FunctionExpression') {
				context.report({ node: fn, messageId: 'renderShape' });
				return;
			}
			let returned: TSESTree.Expression | null | undefined;
			if (fn.body.type === 'BlockStatement') {
				const last = fn.body.body.at(-1);
				returned = last?.type === 'ReturnStatement' ? last.argument : undefined;
			} else {
				returned = fn.body;
			}
			const result = returned && unwrap(returned);
			if (!result || result.type !== 'ObjectExpression') {
				context.report({ node: fn, messageId: 'renderShape' });
				return;
			}
			let hasTemplate = false;
			for (const property of result.properties) {
				const key = keyName(property);
				if (!key || !RENDER_KEYS.includes(key)) {
					context.report({ node: property, messageId: 'renderKey', data: { key: key ?? '...' } });
					continue;
				}
				if (key !== 'template' || property.type !== 'Property') continue;
				hasTemplate = true;
				const value = property.value;
				const isString =
					(value.type === 'Literal' && typeof value.value === 'string') || value.type === 'TemplateLiteral';
				if (!isString) context.report({ node: value, messageId: 'templateString' });
			}
			if (!hasTemplate) context.report({ node: result, messageId: 'renderShape' });
		};

		const checkNotes = (object: TSESTree.ObjectExpression) => {
			const notes = object.properties.find((property) => keyName(property) === 'notes');
			if (!notes || notes.type !== 'Property') return;
			const value = notes.value;
			const literal = (node: TSESTree.Node) =>
				(node.type === 'Literal' && typeof node.value === 'string') ||
				(node.type === 'TemplateLiteral' && node.expressions.length === 0);
			const valid =
				value.type === 'ObjectExpression' &&
				value.properties.length === NOTES_KEYS.length &&
				NOTES_KEYS.every((key) =>
					value.properties.some(
						(property) => property.type === 'Property' && keyName(property) === key && literal(property.value),
					),
				);
			if (!valid) context.report({ node: value, messageId: 'notesShape' });
		};

		const checkMeta = (node: TSESTree.ExportDefaultDeclaration) => {
			const call = node.declaration;
			const config =
				call.type === 'CallExpression' &&
				call.callee.type === 'Identifier' &&
				call.callee.name === 'defineStories' &&
				call.arguments.length === 1
					? call.arguments[0]
					: undefined;
			if (!config || config.type !== 'ObjectExpression') {
				context.report({ node, messageId: 'defaultExport' });
				return;
			}
			checkKeys(config, META_KEYS);
			checkRender(config);
			const title = config.properties.find((property) => keyName(property) === 'title');
			if (
				!title ||
				title.type !== 'Property' ||
				title.value.type !== 'Literal' ||
				typeof title.value.value !== 'string'
			) {
				context.report({ node: title ?? config, messageId: 'titleLiteral' });
				return;
			}
			const id = sanitize(title.value.value);
			const file = path.basename(context.filename).replace(/\.stories\.ts$/, '');
			if (file !== id) {
				context.report({ node: title, messageId: 'titleMatchesFile', data: { title: title.value.value, id } });
			}
		};

		const checkStory = (node: TSESTree.ExportNamedDeclaration) => {
			const declaration = node.declaration;
			if (
				!declaration ||
				declaration.type !== 'VariableDeclaration' ||
				declaration.kind !== 'const' ||
				declaration.declarations.length !== 1
			) {
				context.report({ node, messageId: declaration ? 'onlyStoryExports' : 'storyShape' });
				return;
			}
			const [variable] = declaration.declarations;
			const annotation = variable.id.typeAnnotation?.typeAnnotation;
			const typed =
				annotation?.type === 'TSTypeReference' &&
				annotation.typeName.type === 'Identifier' &&
				annotation.typeName.name === 'Story';
			const init = variable.init && unwrap(variable.init);
			if (variable.id.type !== 'Identifier' || !typed || !init || init.type !== 'ObjectExpression') {
				context.report({ node: variable, messageId: 'storyShape' });
				return;
			}
			const name = variable.id.name;
			const id = sanitize(startCase(name));
			if (!/^[A-Z][A-Za-z0-9]*$/.test(name)) {
				context.report({ node: variable.id, messageId: 'storyName', data: { name, id } });
			}
			const other = stories.get(id);
			if (other) context.report({ node: variable.id, messageId: 'duplicateId', data: { name, id, other } });
			else stories.set(id, name);
			checkKeys(init, STORY_KEYS);
			checkRender(init);
			checkNotes(init);
		};

		return {
			ImportDeclaration(node) {
				if (node.source.value.startsWith('@storybook/')) context.report({ node, messageId: 'storybookImport' });
			},
			ExportDefaultDeclaration(node) {
				defaultExports++;
				checkMeta(node);
			},
			ExportNamedDeclaration(node) {
				if (node.exportKind === 'type' || node.source || node.specifiers.length > 0) {
					context.report({ node, messageId: 'onlyStoryExports' });
					return;
				}
				checkStory(node);
			},
			ExportAllDeclaration(node) {
				context.report({ node, messageId: 'onlyStoryExports' });
			},
			'Program:exit'(node: TSESTree.Program) {
				if (defaultExports !== 1) context.report({ node, messageId: 'defaultExport' });
				if (stories.size === 0) context.report({ node, messageId: 'noStories' });
			},
		};
	},
});
