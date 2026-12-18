import { type Decorator, type PropertyAssignment, type SourceFile, SyntaxKind } from 'ts-morph';
import { getButtonText, hasSignificantSiblings, type HTMLElement, isInHeading } from './html-utils';

export function shouldProcessFile(file: string): boolean {
	return file.endsWith('.ts') || file.endsWith('.html');
}

export function hasAccordionTriggers(content: string): boolean {
	return content.includes('brnAccordionTrigger') || content.includes('hlmAccordionTrigger');
}

export interface TemplateInfo {
	text: string;
	startLine: number;
	propertyAssignment?: PropertyAssignment; // The AST node for "template: `...`"
	originalQuoteStyle?: string; // '`' or '"' or "'"
}

export function extractInlineTemplate(sourceFile: SourceFile): TemplateInfo | null {
	const decorators = sourceFile.getDescendantsOfKind(SyntaxKind.Decorator);

	for (const decorator of decorators) {
		const template = findComponentTemplate(decorator);
		if (template) return template;
	}

	return null;
}

/**
 * Checks if a decorator is @Component and extracts its template
 *
 * The AST (Abstract Syntax Tree) structure looks like this:
 *
 * Decorator (@Component)
 *   └── CallExpression (Component(...))
 *       └── ObjectLiteralExpression ({...})
 *           └── PropertyAssignment (template: '...')
 *               ├── Identifier (the word "template")
 *               └── StringLiteral (the actual template string)
 *
 * We need to navigate down this tree to find the template!
 */
export function findComponentTemplate(decorator: Decorator): TemplateInfo | null {
	const callExpression = decorator.getCallExpression();

	if (callExpression?.getExpression().getText() !== 'Component') {
		return null;
	}

	const args = callExpression.getArguments();

	if (args.length === 0 || args[0].getKind() !== SyntaxKind.ObjectLiteralExpression) {
		return null;
	}

	const objLiteral = args[0].asKindOrThrow(SyntaxKind.ObjectLiteralExpression);

	const templateProp = objLiteral.getProperty('template');

	if (!templateProp || templateProp.getKind() !== SyntaxKind.PropertyAssignment) {
		return null; // No template property, must use templateUrl or external file
	}

	const propAssignment = templateProp.asKindOrThrow(SyntaxKind.PropertyAssignment);

	const initializer = propAssignment.getInitializer();

	if (!initializer) return null;

	// Step 7: Get the full text including quotes
	//         Could be: `<div>...</div>` or "<div>...</div>" or '<div>...</div>'
	const fullText = initializer.getText();

	const isStringLiteral = initializer.getKind() === SyntaxKind.StringLiteral; // "..." or '...'
	const isTemplateLiteral = initializer.getKind() === SyntaxKind.NoSubstitutionTemplateLiteral; // `...`

	if (!isStringLiteral && !isTemplateLiteral) {
		return null; // template is something weird like a variable or function call
	}

	const quoteStyle = fullText[0];

	return {
		text: fullText.slice(1, -1),
		startLine: initializer.getStartLineNumber(), // For error messages
		propertyAssignment: propAssignment,
		originalQuoteStyle: quoteStyle, // Remember if it was ` or " or '
	};
}

export type ButtonIssue = 'NotInHeading' | 'HasSiblings' | 'NoIssue';

export interface ButtonAnalysis {
	issue: ButtonIssue;
	button: HTMLElement;
	buttonText: string;
	parent: HTMLElement | null;
	line: number;
}

export function analyzeButton(button: HTMLElement): ButtonAnalysis {
	const buttonText = getButtonText(button);
	const parent = button.parentNode as HTMLElement;

	let issue: ButtonIssue = 'NoIssue';

	if (!isInHeading(button)) {
		issue = 'NotInHeading';
	} else if (hasSignificantSiblings(button)) {
		issue = 'HasSiblings';
	}

	return {
		issue,
		button,
		buttonText,
		parent,
		line: button.range?.[0] || 0,
	};
}
