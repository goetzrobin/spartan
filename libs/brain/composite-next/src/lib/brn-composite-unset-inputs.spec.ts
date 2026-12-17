import type { Type } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { BrnCompositeImports, BrnCompositeItem, BrnCompositeRoot } from '../index';

async function instanceOf<Directive>(type: Type<Directive>, template: string): Promise<Directive> {
	const view = await render(template, {
		imports: [...BrnCompositeImports],
		componentProperties: { unset: null },
	});
	return view.fixture.debugElement.query(By.directive(type)).injector.get(type);
}

describe('unset composite inputs', () => {
	it('reads every unset input of a root as undefined, without a value', async () => {
		const target = await instanceOf(BrnCompositeRoot, `<div brnCompositeRoot></div>`);
		expect([
			target.dir(),
			target.disabledIndices(),
			target.itemSizes(),
			target.loopTarget(),
			target.highlightedIndex(),
		]).toEqual([undefined, undefined, undefined, undefined, undefined]);
	});

	it('reads every unset input of a root as undefined, with null from the template', async () => {
		const target = await instanceOf(
			BrnCompositeRoot,
			`<div brnCompositeRoot [dir]="unset" [disabledIndices]="unset" [itemSizes]="unset" [loopTarget]="unset" [highlightedIndex]="unset"></div>`,
		);
		expect([
			target.dir(),
			target.disabledIndices(),
			target.itemSizes(),
			target.loopTarget(),
			target.highlightedIndex(),
		]).toEqual([undefined, undefined, undefined, undefined, undefined]);
	});

	it('reads every unset input of an item as undefined, without a value', async () => {
		const target = await instanceOf(BrnCompositeItem, `<div brnCompositeRoot><div brnCompositeItem></div></div>`);
		expect([target.explicitIndex(), target.labelElement(), target.metadata()]).toEqual([
			undefined,
			undefined,
			undefined,
		]);
	});

	it('reads every unset input of an item as undefined, with null from the template', async () => {
		const target = await instanceOf(
			BrnCompositeItem,
			`<div brnCompositeRoot><div brnCompositeItem [index]="unset" [labelElement]="unset" [metadata]="unset"></div></div>`,
		);
		expect([target.explicitIndex(), target.labelElement(), target.metadata()]).toEqual([
			undefined,
			undefined,
			undefined,
		]);
	});
});
