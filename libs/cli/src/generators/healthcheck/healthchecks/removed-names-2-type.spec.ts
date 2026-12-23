import { findRemovedNames } from './removed-names-2';

const hosts = (entry: string) => `@Directive({ selector: '[appX]', hostDirectives: [${entry}] })\nexport class X {}\n`;

describe('the type input 2.0 does not have', () => {
	it.each([
		['BrnCollapsibleTrigger', 'collapsible', 'trigger-type-input'],
		['HlmCollapsibleTrigger', 'collapsible', 'trigger-type-input'],
		['BrnToggle', 'toggle', 'button-type-input'],
		['HlmToggle', 'toggle', 'button-type-input'],
		['BrnToggleGroupItem', 'toggle-group', 'item-type-input'],
		['HlmToggleGroupItem', 'toggle-group', 'item-type-input'],
		['BrnDialogTrigger', 'dialog', 'trigger-type-input'],
		['HlmDialogTrigger', 'dialog', 'trigger-type-input'],
		['BrnAlertDialogTrigger', 'dialog', 'trigger-type-input'],
		['HlmAlertDialogTrigger', 'dialog', 'trigger-type-input'],
		['BrnSheetTrigger', 'sheet', 'trigger-type-input'],
		['HlmSheetTrigger', 'sheet', 'trigger-type-input'],
		['BrnDrawerTrigger', 'drawer', 'trigger-type-input'],
		['HlmDrawerTrigger', 'drawer', 'trigger-type-input'],
		['HlmAlertDialogAction', 'dialog', 'alert-action-type-input'],
		['HlmAlertDialogCancel', 'dialog', 'alert-action-type-input'],
	])('is found on %s in the code that names it', (directive, map, row) => {
		const found = { map, row, line: 1 };

		expect(findRemovedNames(hosts(`{ directive: ${directive}, inputs: ['value', 'type'] }`))).toEqual([
			{ ...found, found: `inputs: ['type'] of ${directive}` },
		]);
		expect(findRemovedNames(hosts(`{ inputs: ["type: buttonType"], directive: ${directive} }`))).toEqual([
			{ ...found, found: `inputs: ['type'] of ${directive}` },
		]);
		expect(
			findRemovedNames(
				`createComponent(App, { directives: [{ type: ${directive}, bindings: [inputBinding('type', t)] }] });`,
			),
		).toEqual([{ ...found, found: `inputBinding('type') of ${directive}` }]);
	});

	it.each([
		['another input', hosts("{ directive: HlmToggle, inputs: ['value', 'disabled: type'] }")],
		['another directive', hosts("{ directive: AppToggle, inputs: ['type'] }")],
		['the directive alone', hosts('HlmToggle')],
		['a comment', "// hostDirectives: [{ directive: HlmToggle, inputs: ['type'] }]\n"],
		[
			'a type in a template, which keeps working',
			'<button hlmToggle type="submit"></button><button hlmToggle [type]="t"></button>',
		],
		['an input of a component nobody can name', "fixture.componentRef.setInput('type', 'submit'); // HlmToggle\n"],
	])('is not found in %s', (_, text) => {
		expect(findRemovedNames(text)).toEqual([]);
	});
});
