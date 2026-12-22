import ts from 'typescript';

export interface FunctionCall {
	start: number;
	/** The first argument as written. */
	argument: string;
	/** The names of its properties, or null when it is not an object literal or spreads another one. */
	properties: string[] | null;
}

/** The calls of a function by its name that have an argument. */
export function callsOf(text: string, names: readonly string[]): FunctionCall[] {
	if (!names.some((name) => text.includes(name))) return [];
	const calls: FunctionCall[] = [];
	const walk = (node: ts.Node) => {
		if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && names.includes(node.expression.text)) {
			const [argument] = node.arguments;
			if (argument !== undefined) {
				const isPlain = ts.isObjectLiteralExpression(argument) && !argument.properties.some(ts.isSpreadAssignment);
				const properties = isPlain ? argument.properties.map((property) => property.name?.getText() ?? '') : null;
				calls.push({ start: node.getStart(), argument: argument.getText(), properties });
			}
		}
		ts.forEachChild(node, walk);
	};
	walk(ts.createSourceFile('file.ts', text, ts.ScriptTarget.Latest, true));
	return calls;
}
