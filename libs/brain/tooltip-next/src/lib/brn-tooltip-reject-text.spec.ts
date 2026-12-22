import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnTooltipImports } from '../index';

function host(template: string): Type<unknown> {
	@Component({ imports: [BrnTooltipImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Host {}
	return Host;
}

function render(template: string): void {
	TestBed.createComponent(host(template)).detectChanges();
}

const rest =
	'In 2.0 it is only the root and shows no content of its own. ' +
	'Fix: wrap the trigger in an element with `brnTooltip`, put `brnTooltipTrigger` on the trigger and write ' +
	'the content in an element with `brnTooltipPopup` and `*brnTooltipPortal`.';

describe('brnTooltip with the 1.x content, in a template that is not type checked', () => {
	it.each([
		{ on: 'an element', template: '<button brnTooltip="Save">Icon</button>' },
		{ on: 'ng-container', template: '<ng-container brnTooltip="Save"></ng-container>' },
	])('throws for a text on $on', ({ template }) => {
		expect(() => render(template)).toThrow(`brnTooltip got the text "Save". ${rest}`);
	});

	it('throws for a template', () => {
		const template = '<ng-template #tip>Save</ng-template><button [brnTooltip]="tip">Icon</button>';
		expect(() => render(template)).toThrow(`brnTooltip got a value. ${rest}`);
	});

	it.each(['<div brnTooltip></div>', '<ng-container brnTooltip></ng-container>'])('accepts %s', (template) => {
		expect(() => render(template)).not.toThrow();
	});
});
