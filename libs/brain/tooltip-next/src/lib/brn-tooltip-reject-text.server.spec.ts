import { createCompilerHost, performCompilation, readConfiguration } from '@angular/compiler-cli';
import { resolve } from 'node:path';
import { flattenDiagnosticMessageText } from 'typescript';

const LIBS = resolve(import.meta.dirname, '../../../..');
const FIXTURE = resolve(LIBS, 'brain/tooltip-next/src/lib/brn-tooltip-text-fixture.ts');

const TEMPLATES = {
	'hlmTooltip with a text': '<div hlmTooltip="Save"></div>',
	'hlmTooltip with a text on ng-container': '<ng-container hlmTooltip="Save"></ng-container>',
	'hlmTooltip with a template': '<ng-template #tip>Save</ng-template><div [hlmTooltip]="tip"></div>',
	'brnTooltip with a text': '<div brnTooltip="Save"></div>',
	'brnTooltip with a template': '<ng-template #tip>Save</ng-template><div [brnTooltip]="tip"></div>',
	'a bare hlmTooltip': '<div hlmTooltip></div><ng-container hlmTooltip></ng-container>',
	'a bare brnTooltip': '<div brnTooltip></div><ng-container brnTooltip></ng-container><brn-tooltip></brn-tooltip>',
};

const source = [
	"import { Component } from '@angular/core';",
	"import { BrnTooltipImports } from '@spartan-ng/brain/tooltip-next';",
	"import { HlmTooltipImports } from '@spartan-ng/helm/tooltip-next';",
	...Object.values(TEMPLATES).map(
		(template, index) =>
			`@Component({ imports: [${template.includes('hlm') ? 'Hlm' : 'Brn'}TooltipImports], template: \`${template}\` }) export class Case${index} {}`,
	),
].join('\n');

function errorsOf(strictTemplates: boolean): Record<string, string[]> {
	const { options } = readConfiguration(resolve(LIBS, 'helm/tsconfig.lib.json'), {
		noEmit: true,
		declaration: false,
		declarationMap: false,
		inlineSources: false,
		strictTemplates,
	});
	const host = createCompilerHost({ options });
	const [fileExists, readFile] = [host.fileExists.bind(host), host.readFile.bind(host)];
	host.fileExists = (path) => path === FIXTURE || fileExists(path);
	host.readFile = (path) => (path === FIXTURE ? source : readFile(path));
	const { diagnostics } = performCompilation({ rootNames: [FIXTURE], options, host });
	const errors: Record<string, string[]> = Object.fromEntries(Object.keys(TEMPLATES).map((name) => [name, []]));
	for (const { file, start, messageText } of diagnostics) {
		const line = file?.getLineAndCharacterOfPosition(start ?? 0).line ?? 0;
		const name = Object.keys(TEMPLATES)[line - 3] ?? `outside the templates (${file?.fileName})`;
		(errors[name] ??= []).push(flattenDiagnosticMessageText(messageText, ' '));
	}
	return errors;
}

describe('a tooltip root that gets the 1.x content', () => {
	it('does not compile with strictTemplates, and a bare root does', { timeout: 60_000 }, () => {
		const text = ['Type \'"Save"\' is not assignable to type \'""\'.'];
		const template = ["Type 'TemplateRef<any>' is not assignable to type '\"\"'."];
		expect(errorsOf(true)).toEqual({
			'hlmTooltip with a text': text,
			'hlmTooltip with a text on ng-container': text,
			'hlmTooltip with a template': template,
			'brnTooltip with a text': text,
			'brnTooltip with a template': template,
			'a bare hlmTooltip': [],
			'a bare brnTooltip': [],
		});
	});

	it('compiles without strictTemplates, where the root throws instead', { timeout: 60_000 }, () => {
		expect(Object.values(errorsOf(false)).flat()).toEqual([]);
	});
});
