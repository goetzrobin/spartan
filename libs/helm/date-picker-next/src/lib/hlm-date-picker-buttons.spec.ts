import { signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCalendarImports } from '@spartan-ng/helm/calendar-next';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmPopoverImports } from '@spartan-ng/helm/popover-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { HlmDatePickerImports } from '../index';
import { editFormat, field, parse, popup } from './hlm-date-picker-host.test';

const june = new Date(2024, 5, 15);

async function shown(attributes: string, clear: string, properties: object = {}) {
	const view = await render(
		`<hlm-date-picker [editFormat]="editFormat" [parse]="parse" ${attributes}>
			<hlm-date-picker-input-group>
				<input hlmDatePickerInput id="date-input" placeholder="dd/MM/yyyy" />
				<hlm-input-group-addon align="inline-end">
					<button ${clear} aria-label="Clear date">x</button>
					<button hlmInputGroupButton size="icon-xs" hlmDatePickerTrigger aria-label="Open calendar">o</button>
				</hlm-input-group-addon>
			</hlm-date-picker-input-group>
			${popup()}
		</hlm-date-picker>`,
		{
			imports: [
				...HlmDatePickerImports,
				...HlmPopoverImports,
				...HlmCalendarImports,
				...HlmInputGroupImports,
				...HlmButtonImports,
			],
			componentProperties: { editFormat, parse, june, ...properties },
		},
	);
	await view.fixture.whenStable();
	return view;
}

describe('the buttons of a date field in an input group', () => {
	const named = (name: string): HTMLElement => screen.getByRole('button', { name });

	it.each([
		{ setting: 'disabled', clear: 'hlmDatePickerClear', locks: [true, true] },
		{ setting: 'disabled', clear: 'hlmInputGroupButton size="icon-xs" hlmDatePickerClear', locks: [true, true] },
		{ setting: 'readOnly', clear: 'hlmDatePickerClear', locks: [true, false] },
		{ setting: 'readOnly', clear: 'hlmInputGroupButton size="icon-xs" hlmDatePickerClear', locks: [true, false] },
	])('are locked with the picker, from the start and later: $setting, $clear', async ({ setting, clear, locks }) => {
		const locked = signal(true);
		const view = await shown(`[defaultValue]="june" [${setting}]="locked()"`, clear, { locked });
		const off = (): boolean[] =>
			['Clear date', 'Open calendar'].map((name) =>
				['disabled', 'data-disabled'].every((mark) => named(name).hasAttribute(mark)),
			);
		expect(off()).toEqual(locks);
		locked.set(false);
		await view.fixture.whenStable();
		expect(off()).toEqual([false, false]);
		locked.set(true);
		await view.fixture.whenStable();
		expect(off()).toEqual(locks);
	});

	it('looks like a button of the group without another directive', async () => {
		await shown('[defaultValue]="june"', 'hlmDatePickerClear');
		expect(named('Clear date')).toHaveClass(
			'spartan-button-variant-ghost',
			'spartan-input-group-button',
			'spartan-input-group-button-size-icon-xs',
		);
	});

	it.each(['hlmDatePickerClear', 'hlmInputGroupButton hlmDatePickerClear'])(
		'leave the clear button out of the tab order, and an emptied text clears the date with the keyboard: %s',
		async (clear) => {
			const changed = vi.fn();
			await shown('[defaultValue]="june" (valueChange)="changed($event)"', clear, { changed });
			await userEvent.tab();
			expect(field()).toHaveFocus();
			await userEvent.tab();
			expect(named('Open calendar')).toHaveFocus();
			await userEvent.tab({ shift: true });
			expect(field()).toHaveFocus();
			await userEvent.keyboard('{Backspace}');
			expect(field()).toHaveValue('');
			await userEvent.keyboard('{Enter}');
			expect(changed).toHaveBeenCalledExactlyOnceWith(null);
			expect(screen.queryByRole('button', { name: 'Clear date' })).toBeNull();
		},
	);

	it('is disabled with the picker: a trigger that is a button of its own', async () => {
		await render(
			`<hlm-date-picker [disabled]="true"><button hlmBtn hlmDatePickerTrigger aria-label="Date">x</button></hlm-date-picker>`,
			{ imports: [...HlmDatePickerImports, ...HlmButtonImports] },
		);
		expect(named('Date')).toHaveAttribute('disabled');
		expect(named('Date')).toHaveAttribute('data-disabled');
	});

	it.each([
		{ name: 'beside a trigger, where no text can be deleted', attributes: '', group: '', tabindex: null },
		{
			name: 'with a tabindex of its own',
			attributes: 'tabindex="0"',
			group: '<input hlmDatePickerInput />',
			tabindex: '0',
		},
		{
			name: 'beside a disabled field, whose text can not be deleted',
			attributes: '',
			group: '<input hlmDatePickerInput disabled />',
			tabindex: null,
		},
		{
			name: 'with a bound tabindex of its own',
			attributes: '[tabindex]="0"',
			group: '<input hlmDatePickerInput />',
			tabindex: '0',
		},
	])('keep the clear button in the tab order: $name', async ({ attributes, group, tabindex }) => {
		await render(
			`<hlm-date-picker [defaultValue]="june">
				${group}
				<button hlmDatePickerClear aria-label="Clear date" ${attributes}>x</button>
				<button hlmDatePickerTrigger aria-label="Open calendar">o</button>
			</hlm-date-picker>`,
			{ imports: [...HlmDatePickerImports], componentProperties: { june } },
		);
		expect(named('Clear date').getAttribute('tabindex')).toBe(tabindex);
	});

	it.each([
		{ attributes: '', type: 'button' },
		{ attributes: 'type="reset"', type: 'reset' },
	])('gives the clear button a type only when it has none: "$attributes"', async ({ attributes, type }) => {
		await shown('[defaultValue]="june"', `hlmDatePickerClear ${attributes}`);
		expect(named('Clear date')).toHaveAttribute('type', type);
	});
});
