import { basename, dirname, join } from 'node:path/posix';
import ts from 'typescript';

/** A component, directive or module of a TypeScript file, as its decorator writes it. */
export interface DecoratedClass {
	decorator: 'Component' | 'Directive' | 'NgModule';
	name: string;
	/** What `imports` lists, as written, or null when the decorator has none: then a module declares the class. */
	imports: string | null;
	declarations: string;
	/** Where the inline template stands in the file, or null when it is a file of its own. */
	template: { start: number; end: number } | null;
	templateUrl: string | null;
	/** Whether a part of the template is not in the decorator: a name, a value put into a string, or a spread config. */
	hasOpaqueTemplate: boolean;
}

/** Whether the config gives the template in a way that only running the code can tell. */
function isTemplateOpaque(config: ts.ObjectLiteralExpression): boolean {
	return config.properties.some((property) => {
		if (ts.isSpreadAssignment(property)) return true;
		const name = property.name?.getText().replace(/['"[\]]/g, '');
		if (name !== 'template' && name !== 'templateUrl') return false;
		return !ts.isPropertyAssignment(property) || !ts.isStringLiteralLike(property.initializer);
	});
}

const DECORATORS = ['Component', 'Directive', 'NgModule'] as const;

const propertyOf = (config: ts.ObjectLiteralExpression, name: string) =>
	config.properties.find(
		(property): property is ts.PropertyAssignment =>
			ts.isPropertyAssignment(property) &&
			(ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) &&
			property.name.text === name,
	)?.initializer;

/** The components, directives and modules of a TypeScript file. */
export function decoratedClasses(
	text: string,
	source = ts.createSourceFile('file.ts', text, ts.ScriptTarget.Latest, true),
): DecoratedClass[] {
	const found: DecoratedClass[] = [];
	const walk = (node: ts.Node) => {
		if (ts.isClassDeclaration(node)) {
			for (const { expression } of ts.getDecorators(node) ?? []) {
				if (!ts.isCallExpression(expression) || !ts.isIdentifier(expression.expression)) continue;
				const called = expression.expression.text;
				const decorator = DECORATORS.find((name) => name === called);
				const [config] = expression.arguments;
				if (decorator === undefined || config === undefined || !ts.isObjectLiteralExpression(config)) continue;
				const template = propertyOf(config, 'template');
				const url = propertyOf(config, 'templateUrl');
				found.push({
					decorator,
					name: node.name?.text ?? '',
					imports: propertyOf(config, 'imports')?.getText() ?? null,
					declarations: propertyOf(config, 'declarations')?.getText() ?? '',
					template: template === undefined ? null : { start: template.getStart(), end: template.end },
					templateUrl: url !== undefined && ts.isStringLiteralLike(url) ? url.text : null,
					hasOpaqueTemplate: isTemplateOpaque(config),
				});
			}
		}
		ts.forEachChild(node, walk);
	};
	walk(source);
	return found;
}

/** Whether a component of `file` has `template` as its template file. */
export const hasTemplateFile = (file: string, { templateUrl }: DecoratedClass, template: string) =>
	templateUrl !== null && join(dirname(file), templateUrl) === template;

/** The component of a template, read from the TypeScript file beside it: the only one that names the template. */
export function ownerOf(component: string, templateFile: string): DecoratedClass | null {
	const owners = decoratedClasses(component).filter(
		({ templateUrl }) => templateUrl !== null && basename(templateUrl) === basename(templateFile),
	);
	return owners.length === 1 ? owners[0] : null;
}
