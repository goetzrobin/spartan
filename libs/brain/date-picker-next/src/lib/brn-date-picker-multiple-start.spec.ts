import { ChangeDetectionStrategy, Component, signal, viewChildren } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { BrnCalendarValue } from '@spartan-ng/brain/calendar-next';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { BRN_FORM_CONTROL, type BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { BrnDatePicker, type BrnDatePickerMode } from '../index';

type Value = BrnCalendarValue<Date>;

const june = (day: number): Date => new Date(2024, 5, day);

@Component({
	imports: [BrnDatePicker, BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field"><div brnDatePicker [mode]="mode()" [value]="value()"></div></div>
		<div brnDatePicker mode="multiple" [formControl]="form"></div>
	`,
})
class Host {
	public readonly controls = viewChildren<BrnDatePicker<Date>, BrnFormControlRef<unknown>>(BrnDatePicker, {
		read: BRN_FORM_CONTROL,
	});
	public readonly mode = signal<BrnDatePickerMode>('multiple');
	public readonly value = signal<Value | undefined>(undefined);
	public readonly form = new FormControl<Value>(null, [Validators.required]);
}

async function create(configure: (host: Host) => void = () => undefined) {
	const fixture = TestBed.createComponent(Host);
	configure(fixture.componentInstance);
	await fixture.whenStable();
	const host = fixture.componentInstance;
	const control = (index: number): BrnFormControlRef<unknown> => {
		const found = host.controls()[index];
		if (found === undefined) throw new Error(`no control ${index}`);
		return found;
	};
	const propose = async (value: Value, index = 0): Promise<void> => {
		control(index).propose(value, 'none', null);
		await fixture.whenStable();
	};
	const turn = async (mode: BrnDatePickerMode): Promise<void> => {
		host.mode.set(mode);
		await fixture.whenStable();
	};
	return { host, control, propose, turn };
}

const marks = (): readonly string[] =>
	['data-dirty', 'data-filled'].filter((name) => screen.getByTestId('field').hasAttribute(name));

describe('an untouched date picker of several dates', () => {
	it('starts with an empty list, and its field is clean again once the last date is taken away', async () => {
		const { control, propose } = await create();
		expect(control(0).value()).toEqual([]);
		expect(marks()).toEqual([]);
		await propose([june(15)]);
		expect(marks()).toEqual(['data-dirty', 'data-filled']);
		await propose([]);
		expect(marks()).toEqual([]);
	});

	it('keeps a bound null and the null of a form, which finds it empty before and after a date', async () => {
		const { host, control, propose } = await create(({ value }) => value.set(null));
		expect(control(0).value()).toBeNull();
		expect(control(1).value()).toBeNull();
		expect(host.form.value).toBeNull();
		expect(host.form.hasError('required')).toBe(true);
		await propose([june(15)], 1);
		expect(host.form.valid).toBe(true);
		await propose([], 1);
		expect(host.form.hasError('required')).toBe(true);
	});

	it('starts with null in the other modes, also when the mode changes before the first date', async () => {
		const { control, turn } = await create(({ mode }) => mode.set('single'));
		expect(control(0).value()).toBeNull();
		await turn('multiple');
		expect(control(0).value()).toEqual([]);
		await turn('single');
		expect(control(0).value()).toBeNull();
	});
});
