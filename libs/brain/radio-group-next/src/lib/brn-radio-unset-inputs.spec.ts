import type { Type } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { BrnRadio, BrnRadioGroup, BrnRadioGroupImports, BrnRadioRoot } from '../index';

async function instanceOf<Directive>(type: Type<Directive>, template: string): Promise<Directive> {
	const view = await render(template, {
		imports: [...BrnRadioGroupImports],
		componentProperties: { unset: null },
	});
	return view.fixture.debugElement.query(By.directive(type)).injector.get(type);
}

describe('unset radio inputs', () => {
	it('reads every unset input of the styled radio as undefined, without a value', async () => {
		const target = await instanceOf(BrnRadio, `<div brnRadioGroup><brn-radio value="a" /></div>`);
		expect([target.class()]).toEqual([undefined]);
	});

	it('reads every unset input of the styled radio as undefined, with null from the template', async () => {
		const target = await instanceOf(BrnRadio, `<div brnRadioGroup><brn-radio value="a" [class]="unset" /></div>`);
		expect([target.class()]).toEqual([undefined]);
	});

	it('reads every unset input of a radio as undefined, without a value', async () => {
		const target = await instanceOf(BrnRadioRoot, `<div brnRadioGroup><brn-radio value="a" /></div>`);
		expect([target.tabIndex(), target.ariaLabel(), target.ariaLabelledby(), target.ariaDescribedby()]).toEqual([
			undefined,
			undefined,
			undefined,
			undefined,
		]);
	});

	it('reads every unset input of a radio as undefined, with null from the template', async () => {
		const target = await instanceOf(
			BrnRadioRoot,
			`<div brnRadioGroup><brn-radio value="a" [tabIndex]="unset" [aria-label]="unset" [aria-labelledby]="unset" [aria-describedby]="unset" /></div>`,
		);
		expect([target.tabIndex(), target.ariaLabel(), target.ariaLabelledby(), target.ariaDescribedby()]).toEqual([
			undefined,
			undefined,
			undefined,
			undefined,
		]);
	});

	it('reads every unset input of a radio group as undefined, without a value', async () => {
		const target = await instanceOf(BrnRadioGroup, `<div brnRadioGroup></div>`);
		expect([target.orientation(), target.ariaLabel(), target.ariaLabelledby(), target.ariaDescribedby()]).toEqual([
			undefined,
			undefined,
			undefined,
			undefined,
		]);
	});

	it('reads every unset input of a radio group as undefined, with null from the template', async () => {
		const target = await instanceOf(
			BrnRadioGroup,
			`<div brnRadioGroup [orientation]="unset" [aria-label]="unset" [aria-labelledby]="unset" [aria-describedby]="unset"></div>`,
		);
		expect([target.orientation(), target.ariaLabel(), target.ariaLabelledby(), target.ariaDescribedby()]).toEqual([
			undefined,
			undefined,
			undefined,
			undefined,
		]);
	});
});
