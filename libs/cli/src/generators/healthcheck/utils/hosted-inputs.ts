import ts from 'typescript';

export interface HostedInput {
	directive: string;
	/** The code as a person looks for it, for example `inputs: ['type']`. */
	written: string;
	start: number;
}

const valueOf = (entry: ts.ObjectLiteralExpression, name: string): ts.Expression | undefined =>
	entry.properties.find(
		(property): property is ts.PropertyAssignment =>
			ts.isPropertyAssignment(property) && property.name.getText().replace(/['"]/g, '') === name,
	)?.initializer;

const itemsOf = (value: ts.Expression | undefined): readonly ts.Expression[] =>
	value !== undefined && ts.isArrayLiteralExpression(value) ? value.elements : [];

const isInput = (item: ts.Expression | undefined, input: string): boolean =>
	item !== undefined && ts.isStringLiteralLike(item) && item.text.split(':')[0].trim() === input;

/**
 * Finds an input of a directive in code: in the `inputs` of a `hostDirectives` entry, and in an `inputBinding` of a
 * directive that `createComponent` or a test adds. `setInput` does not say which directive it reaches.
 */
export function hostedInputs(text: string, input: string): HostedInput[] {
	if (!/\b(?:hostDirectives|inputBinding)\b/.test(text)) return [];
	const found: HostedInput[] = [];
	const visit = (node: ts.Node): void => {
		ts.forEachChild(node, visit);
		if (!ts.isObjectLiteralExpression(node)) return;
		const start = node.getStart();
		const hosted = valueOf(node, 'directive')?.getText();
		if (hosted !== undefined && itemsOf(valueOf(node, 'inputs')).some((item) => isInput(item, input))) {
			found.push({ directive: hosted, written: `inputs: ['${input}']`, start });
		}
		const added = valueOf(node, 'type')?.getText();
		const isBound = itemsOf(valueOf(node, 'bindings')).some(
			(item) =>
				ts.isCallExpression(item) &&
				item.expression.getText() === 'inputBinding' &&
				isInput(item.arguments.at(0), input),
		);
		if (added !== undefined && isBound) found.push({ directive: added, written: `inputBinding('${input}')`, start });
	};
	visit(ts.createSourceFile('file.ts', text, ts.ScriptTarget.Latest, true));
	return found;
}
