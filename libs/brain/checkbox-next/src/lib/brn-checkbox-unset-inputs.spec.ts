import type { Type } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { BrnCheckbox, BrnCheckboxGroup, BrnCheckboxImports, BrnCheckboxRoot } from '../index';

async function instanceOf<Directive>(type: Type<Directive>, template: string): Promise<Directive> {
	const view = await render(template, {
		imports: [...BrnCheckboxImports],
		componentProperties: { unset: null },
	});
	return view.fixture.debugElement.query(By.directive(type)).injector.get(type);
}

describe('unset checkbox inputs', () => {
	it('reads every unset input of the styled checkbox as undefined, without a value', async () => {
		const target = await instanceOf(BrnCheckbox, `<brn-checkbox />`);
		expect([target.class()]).toEqual([undefined]);
	});

	it('reads every unset input of the styled checkbox as undefined, with null from the template', async () => {
		const target = await instanceOf(BrnCheckbox, `<brn-checkbox [class]="unset" />`);
		expect([target.class()]).toEqual([undefined]);
	});

	it('reads every unset input of a checkbox as undefined, without a value', async () => {
		const target = await instanceOf(BrnCheckboxRoot, `<brn-checkbox />`);
		expect([
			target.value(),
			target.uncheckedValue(),
			target.ariaLabel(),
			target.ariaLabelledby(),
			target.ariaDescribedby(),
		]).toEqual([undefined, undefined, undefined, undefined, undefined]);
	});

	it('reads every unset input of a checkbox as undefined, with null from the template', async () => {
		const target = await instanceOf(
			BrnCheckboxRoot,
			`<brn-checkbox [value]="unset" [uncheckedValue]="unset" [aria-label]="unset" [aria-labelledby]="unset" [aria-describedby]="unset" />`,
		);
		expect([
			target.value(),
			target.uncheckedValue(),
			target.ariaLabel(),
			target.ariaLabelledby(),
			target.ariaDescribedby(),
		]).toEqual([undefined, undefined, undefined, undefined, undefined]);
	});

	it('reads every unset input of a checkbox group as undefined, without a value', async () => {
		const target = await instanceOf(BrnCheckboxGroup, `<div brnCheckboxGroup></div>`);
		expect([target.allValues(), target.ariaLabelledby(), target.ariaDescribedby()]).toEqual([
			undefined,
			undefined,
			undefined,
		]);
	});

	it('reads every unset input of a checkbox group as undefined, with null from the template', async () => {
		const target = await instanceOf(
			BrnCheckboxGroup,
			`<div brnCheckboxGroup [allValues]="unset" [aria-labelledby]="unset" [aria-describedby]="unset"></div>`,
		);
		expect([target.allValues(), target.ariaLabelledby(), target.ariaDescribedby()]).toEqual([
			undefined,
			undefined,
			undefined,
		]);
	});
});
