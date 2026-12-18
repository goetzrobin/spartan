import type { Type } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { BrnMeter, BrnMeterImports, BrnMeterLabel, BrnProgress, BrnProgressImports, BrnProgressLabel } from '../index';

async function instanceOf<Directive>(type: Type<Directive>, template: string): Promise<Directive> {
	const view = await render(template, {
		imports: [...BrnMeterImports, ...BrnProgressImports],
		componentProperties: { unset: null },
	});
	return view.fixture.debugElement.query(By.directive(type)).injector.get(type);
}

describe('unset progress and meter inputs', () => {
	it('reads every unset input of a progress as undefined, without a value', async () => {
		const target = await instanceOf(BrnProgress, `<brn-progress />`);
		expect([
			target.id(),
			target.format(),
			target.locale(),
			target.getAriaValueText(),
			target.getValueLabel(),
			target.ariaLabelledby(),
			target.ariaValuetext(),
		]).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined]);
	});

	it('reads every unset input of a progress as undefined, with null from the template', async () => {
		const target = await instanceOf(
			BrnProgress,
			`<brn-progress [id]="unset" [format]="unset" [locale]="unset" [getAriaValueText]="unset" [getValueLabel]="unset" [aria-labelledby]="unset" [aria-valuetext]="unset" />`,
		);
		expect([
			target.id(),
			target.format(),
			target.locale(),
			target.getAriaValueText(),
			target.getValueLabel(),
			target.ariaLabelledby(),
			target.ariaValuetext(),
		]).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined]);
	});

	it('reads every unset input of a progress label as undefined, without a value', async () => {
		const target = await instanceOf(
			BrnProgressLabel,
			`<brn-progress><brn-progress-label>Upload</brn-progress-label></brn-progress>`,
		);
		expect([target.id()]).toEqual([undefined]);
	});

	it('reads every unset input of a progress label as undefined, with null from the template', async () => {
		const target = await instanceOf(
			BrnProgressLabel,
			`<brn-progress><brn-progress-label [id]="unset">Upload</brn-progress-label></brn-progress>`,
		);
		expect([target.id()]).toEqual([undefined]);
	});

	it('reads every unset input of a meter as undefined, without a value', async () => {
		const target = await instanceOf(BrnMeter, `<brn-meter />`);
		expect([
			target.id(),
			target.format(),
			target.locale(),
			target.getAriaValueText(),
			target.getValueLabel(),
			target.ariaLabelledby(),
			target.ariaValuetext(),
		]).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined]);
	});

	it('reads every unset input of a meter as undefined, with null from the template', async () => {
		const target = await instanceOf(
			BrnMeter,
			`<brn-meter [id]="unset" [format]="unset" [locale]="unset" [getAriaValueText]="unset" [getValueLabel]="unset" [aria-labelledby]="unset" [aria-valuetext]="unset" />`,
		);
		expect([
			target.id(),
			target.format(),
			target.locale(),
			target.getAriaValueText(),
			target.getValueLabel(),
			target.ariaLabelledby(),
			target.ariaValuetext(),
		]).toEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined]);
	});

	it('reads every unset input of a meter label as undefined, without a value', async () => {
		const target = await instanceOf(BrnMeterLabel, `<brn-meter><brn-meter-label>Space</brn-meter-label></brn-meter>`);
		expect([target.id()]).toEqual([undefined]);
	});

	it('reads every unset input of a meter label as undefined, with null from the template', async () => {
		const target = await instanceOf(
			BrnMeterLabel,
			`<brn-meter><brn-meter-label [id]="unset">Space</brn-meter-label></brn-meter>`,
		);
		expect([target.id()]).toEqual([undefined]);
	});

	it('keeps null as the value of an indeterminate progress', async () => {
		const target = await instanceOf(BrnProgress, `<brn-progress [value]="unset" />`);
		expect(target.value()).toBeNull();
	});
});
