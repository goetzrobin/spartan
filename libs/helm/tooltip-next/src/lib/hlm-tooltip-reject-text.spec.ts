import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmTooltipImports } from '../index';

function host(template: string): Type<unknown> {
	@Component({ imports: [HlmTooltipImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Host {}
	return Host;
}

function render(template: string): void {
	TestBed.createComponent(host(template)).detectChanges();
}

const rest =
	'In 2.0 it is only the root and shows no content of its own. ' +
	'Fix: wrap the trigger in an element with `hlmTooltip`, put `hlmTooltipTrigger` on the trigger and write ' +
	'the content in an element with `hlmTooltipContent` and `*hlmTooltipPortal`.';

describe('hlmTooltip with the 1.x content, in a template that is not type checked', () => {
	it.each([
		{ on: 'an element', template: '<button hlmTooltip="Save">Icon</button>' },
		{ on: 'ng-container', template: '<ng-container hlmTooltip="Save"></ng-container>' },
	])('throws for a text on $on', ({ template }) => {
		expect(() => render(template)).toThrow(`hlmTooltip got the text "Save". ${rest}`);
	});

	it('throws for a template', () => {
		const template = '<ng-template #tip>Save</ng-template><button [hlmTooltip]="tip">Icon</button>';
		expect(() => render(template)).toThrow(`hlmTooltip got a value. ${rest}`);
	});

	it.each(['<div hlmTooltip></div>', '<ng-container hlmTooltip></ng-container>'])('accepts %s', (template) => {
		expect(() => render(template)).not.toThrow();
	});
});
