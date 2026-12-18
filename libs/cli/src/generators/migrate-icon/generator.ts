import { formatFiles, type Tree } from '@nx/devkit';
import { isImported } from '@schematics/angular/utility/ast-utils';
import ts from 'typescript';
import { applyChangesToString, ChangeType, type StringChange } from '../../utils/string-change';
import { visitFiles } from '../../utils/visit-files';
import type { MigrateIconGeneratorSchema } from './schema';

export async function migrateIconGenerator(tree: Tree, { skipFormat }: MigrateIconGeneratorSchema) {
	replaceImports(tree);
	replaceSelector(tree);
	replaceProvideIcons(tree);
	addAccordionIcon(tree);
	replaceTailwindClasses(tree);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

function replaceTailwindClasses(tree: Tree) {
	visitFiles(tree, '.', (path) => {
		if (!path.endsWith('.ts') && !path.endsWith('.html')) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content || !content.includes('ng-icon')) {
			return;
		}

		const changes: StringChange[] = [];

		const regex = /<ng-icon\b[^>]*>/g;

		let match;

		while ((match = regex.exec(content)) !== null) {
			const startIndex = match.index;

			if (match[0].includes('size=')) {
				continue;
			}

			const classMatch = match[0].match(/class="([^"]*)"/);

			if (!classMatch) {
				continue;
			}

			const className = classMatch[1];

			const classes = className.split(' ');

			const size = classes.find((c: string) => tailwindToSize(c) !== null);

			if (!size) {
				continue;
			}

			const sizeValue = tailwindToSize(size);

			// remove the size class
			let output = match[0]
				.replace(/\b(w|h|size)-\S+\b/g, '')
				.replace(/class=(["'])(\s*)(.+?)(\s*)\1/g, 'class=$1$3$1')
				.replace(/\s*class="\s*"\s*/g, ' ');

			output = output.replace(' hlm ', ` hlm size="${sizeValue}" `);

			changes.push({
				type: ChangeType.Delete,
				start: startIndex,
				length: match[0].length,
			});

			changes.push({
				type: ChangeType.Insert,
				index: startIndex,
				text: output,
			});
		}

		content = applyChangesToString(content, changes);

		tree.write(path, content);
	});
}

function tailwindToSize(className: string): string | null {
	// if this is not a width, height or size class then skip
	if (/\b(w|h|size)-\S+\b/.test(className) === false) {
		return null;
	}

	const [, value] = className.split('-');

	// Handle specific Tailwind keywords
	const keywordMapping = {
		full: '100%',
		screen: '100vw',
		auto: 'auto',
		min: 'min-content',
		max: 'max-content',
		fit: 'fit-content',
	};

	if (keywordMapping[value]) {
		return `${keywordMapping[value]};`;
	}

	const numericValue = parseFloat(value);

	if (!isNaN(numericValue)) {
		const px = numericValue * 4;

		switch (px) {
			case 12:
				return 'xs';
			case 16:
				return 'sm';
			case 24:
				return 'base';
			case 32:
				return 'lg';
			case 48:
				return 'xl';
		}

		return `${px}px`;
	}

	return null;
}

function addAccordionIcon(tree: Tree) {
	visitFiles(tree, '.', (path) => {
		if (!path.endsWith('.ts') && !path.endsWith('.html')) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (!content.includes('hlmAccIcon') && !content.includes('hlmAccordionIcon')) {
			return;
		}

		const changes: StringChange[] = [];

		// if an element is using hlmAccIcon or hlmAccordionIcon and has no name attribute then add the name attribute
		const regex = /<ng-icon\b[^>]*(\bhlmAccIcon\b|\bhlmAccordionIcon\b)[^>]*>/g;

		let match;
		const results: { match: string; index: number }[] = [];

		while ((match = regex.exec(content)) !== null) {
			results.push({ match: match[0], index: match.index });
		}

		if (!results.length) {
			return;
		}

		for (const { match, index } of results) {
			if (!match.includes('name=')) {
				const directive = match.includes('hlmAccIcon') ? 'hlmAccIcon' : 'hlmAccordionIcon';

				const startIndex = index + match.indexOf(directive);

				changes.push({
					type: ChangeType.Insert,
					index: startIndex + directive.length,
					text: ` name="lucideChevronDown"`,
				});
			}
		}

		content = applyChangesToString(content, changes);

		tree.write(path, content);
	});
}

function replaceProvideIcons(tree: Tree) {
	visitFiles(tree, '.', (path) => {
		if (!path.endsWith('.ts')) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		// if the user is importing `provideIcons` from '@spartan-ng/ui-icon-helm' then we need to replace it with `provideIcons` from '@ng-icons/core'
		if (!content || !content?.includes('provideIcons')) {
			return;
		}

		const sourceFile = ts.createSourceFile(path, content, ts.ScriptTarget.Latest, true);

		if (!isImported(sourceFile, 'provideIcons', '@spartan-ng/ui-icon-helm')) {
			return;
		}

		const changes: StringChange[] = [];

		// remove the import of provideIcons from '@spartan-ng/ui-icon-helm'
		// add the import of provideIcons from '@ng-icons/core'
		changes.push({
			type: ChangeType.Delete,
			start: content.indexOf('provideIcons'),
			length: 'provideIcons'.length,
		});

		changes.push({
			type: ChangeType.Insert,
			index: 0,
			text: `import { provideIcons } from '@ng-icons/core';\n`,
		});

		content = applyChangesToString(content, changes);

		tree.write(path, content);
	});
}

function replaceSelector(tree: Tree) {
	// if the element is `<ng-icon hlm` then we need to replace it with `<ng-icon hlm`
	// we also need to replace the closing tag `</ng-icon>` with `</ng-icon>`
	visitFiles(tree, '.', (path) => {
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		content = content.replace(/<hlm-icon/g, '<ng-icon hlm');
		content = content.replace(/<\/hlm-icon>/g, '</ng-icon>');

		tree.write(path, content);
	});
}

function replaceImports(tree: Tree) {
	// ng modules or standalone components will have import arrays that may need updated.
	// if the import is `HlmIconModule` then we need to also import `NgIcon`,
	// if the import is `HlmIconComponent` we need to rename it to `HlmIconDirective` and add the `NgIcon` import.
	visitFiles(tree, '.', (path) => {
		if (!path.endsWith('.ts')) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		const sourceFile = ts.createSourceFile(path, content, ts.ScriptTarget.Latest, true);

		const imports = findHlmIconImports(sourceFile);

		if (imports.length === 0) {
			return;
		}

		const changes: StringChange[] = [];

		for (const identifier of imports) {
			// if the identifier is HlmIconModule then we need to add NgIcon to the imports
			if (identifier.getText() === 'HlmIconModule') {
				changes.push({
					type: ChangeType.Insert,
					index: identifier.getStart(),
					text: 'NgIcon, ',
				});
			}

			// if the identifier is HlmIconComponent then we need to rename it to HlmIconDirective and add NgIcon to the imports
			if (identifier.getText() === 'HlmIconComponent') {
				changes.push({
					type: ChangeType.Insert,
					index: identifier.getStart(),
					text: 'NgIcon, ',
				});
			}

			if (!hasImport(content, 'NgIcon', '@ng-icons/core')) {
				changes.push({
					type: ChangeType.Insert,
					index: 0,
					text: `import { NgIcon } from '@ng-icons/core';\n`,
				});
			}
		}

		content = applyChangesToString(content, changes);

		content = content.replace(/HlmIconComponent/g, 'HlmIconDirective');

		tree.write(path, content);
	});
}

function findHlmIconImports(node: ts.SourceFile): ts.Node[] {
	const matches: ts.Identifier[] = [];

	const visit = (node: ts.Node) => {
		if (
			ts.isPropertyAssignment(node) &&
			node.name.getText() === 'imports' &&
			ts.isArrayLiteralExpression(node.initializer)
		) {
			node.initializer.elements.forEach((element) => {
				if (ts.isIdentifier(element)) {
					if (element.getText() === 'HlmIconModule' || element.getText() === 'HlmIconComponent') {
						matches.push(element);
					}
				}
			});
		}

		ts.forEachChild(node, visit);
	};

	visit(node);

	return matches;
}

function hasImport(contents: string, importName: string, importPath: string): boolean {
	const sourceFile = ts.createSourceFile('temp.ts', contents, ts.ScriptTarget.Latest, true);
	return isImported(sourceFile, importName, importPath);
}

export default migrateIconGenerator;
