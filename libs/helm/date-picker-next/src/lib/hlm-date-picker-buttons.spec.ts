import { signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmButtonImports as HlmButtonNextImports } from '@spartan-ng/helm/button-next';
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
		const marks = (): boolean[][] =>
			['Clear date', 'Open calendar'].map((name) =>
				['disabled', 'data-disabled'].map((mark) => named(name).hasAttribute(mark)),
			);
		const both = (on: boolean[]): boolean[][] => on.map((lock) => [lock, lock]);
		expect(marks()).toEqual(both(locks));
		locked.set(false);
		await view.fixture.whenStable();
		expect(marks()).toEqual(both([false, false]));
		locked.set(true);
		await view.fixture.whenStable();
		expect(marks()).toEqual(both(locks));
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
		{ order: 'the button first', imports: [...HlmButtonNextImports, ...HlmDatePickerImports] },
		{ order: 'the date picker first', imports: [...HlmDatePickerImports, ...HlmButtonNextImports] },
	])('keep their marks and the tab order on a 2.x button: $order', async ({ imports }) => {
		const locked = signal(false);
		const view = await render(
			`<hlm-date-picker [defaultValue]="june" [disabled]="locked()">
				<input hlmDatePickerInput />
				<button hlmBtn hlmDatePickerClear aria-label="Clear date">x</button>
				<button hlmBtn hlmDatePickerTrigger aria-label="Open calendar">o</button>
			</hlm-date-picker>`,
			{ imports, componentProperties: { june, locked } },
		);
		await view.fixture.whenStable();
		expect(named('Clear date').getAttribute('tabindex')).toBe('-1');
		locked.set(true);
		await view.fixture.whenStable();
		for (const name of ['Clear date', 'Open calendar']) {
			expect(named(name)).toHaveAttribute('disabled');
			expect(named(name)).toHaveAttribute('data-disabled');
		}
		locked.set(false);
		await view.fixture.whenStable();
		expect(named('Clear date').getAttribute('tabindex')).toBe('-1');
		for (const name of ['Clear date', 'Open calendar']) {
			expect(named(name)).not.toHaveAttribute('disabled');
			expect(named(name)).not.toHaveAttribute('data-disabled');
		}
	});

	it.each([
		{ attributes: '', type: 'button' },
		{ attributes: 'type="reset"', type: 'reset' },
	])('gives the clear button a type only when it has none: "$attributes"', async ({ attributes, type }) => {
		await shown('[defaultValue]="june"', `hlmDatePickerClear ${attributes}`);
		expect(named('Clear date')).toHaveAttribute('type', type);
	});
});
