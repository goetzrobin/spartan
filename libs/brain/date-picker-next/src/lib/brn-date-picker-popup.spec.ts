import { signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnCalendarImports } from '@spartan-ng/brain/calendar-next';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { at, datePickerImports, dayOf, editFormat, field, parse } from './brn-date-picker-host.test';

const trigger = (): HTMLElement => screen.getByTestId('trigger');

async function picker(
	attributes: string,
	properties: object = {},
	around: (inner: string) => string = (inner) => inner,
) {
	const view = await render(
		around(`<div brnDatePicker data-testid="picker" ${attributes}>
			<button brnDatePickerTrigger data-testid="trigger"><brn-date-picker-value placeholder="Pick a date" /></button>
			<brn-date-picker-inputs />
			<brn-test-date-popup />
		</div>`),
		{
			imports: [...datePickerImports, ReactiveFormsModule, ...BrnFieldImports],
			componentProperties: { ...properties },
		},
	);
	await view.fixture.whenStable();
	return view;
}

describe('a date picker opened by its trigger', () => {
	it('shows the placeholder, then the picked date, and stays open', async () => {
		const changed = vi.fn();
		const closed = vi.fn();
		await picker('(valueChange)="changed($event)" (openChange)="closed($event)"', { changed, closed });
		expect(trigger()).toHaveTextContent('Pick a date');
		expect(trigger()).toHaveAttribute('data-placeholder');
		await userEvent.click(trigger());
		await screen.findByTestId('popup');
		await userEvent.click(dayOf(at(2024, 6, 15)));
		expect(changed).toHaveBeenCalledExactlyOnceWith(at(2024, 6, 15));
		await vi.waitFor(() => expect(trigger()).toHaveTextContent('Sat Jun 15 2024'));
		expect(trigger()).not.toHaveAttribute('data-placeholder');
		expect(screen.getByTestId('popup')).toBeInTheDocument();
		expect(closed).toHaveBeenCalledExactlyOnceWith(true);
	});

	it('closes after a pick with closeOnSelect and gives focus back to the trigger', async () => {
		await picker('closeOnSelect');
		await userEvent.click(trigger());
		await screen.findByTestId('popup');
		await userEvent.click(dayOf(at(2024, 6, 15)));
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
		await vi.waitFor(() => expect(trigger()).toHaveFocus());
	});

	it.each(['mouse', 'Enter'])(
		'keeps the focus on the trigger after a pick of a day of the next month with closeOnSelect (%s)',
		async (how) => {
			await picker('closeOnSelect');
			await userEvent.click(trigger());
			await screen.findByTestId('popup');
			if (how === 'mouse') {
				await userEvent.click(dayOf(at(2024, 7, 1)));
			} else {
				dayOf(at(2024, 7, 1)).focus();
				await userEvent.keyboard('{Enter}');
			}
			await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
			await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
			expect(trigger()).toHaveFocus();
			expect(trigger()).toHaveTextContent('Mon Jul 01 2024');
		},
	);

	it.each(['mouse', 'Enter'])(
		'closes with closeOnSelect on the day a required picker has already (%s)',
		async (how) => {
			const changed = vi.fn();
			await picker('closeOnSelect required [defaultValue]="date" (valueChange)="changed($event)"', {
				date: at(2024, 6, 15),
				changed,
			});
			await userEvent.click(trigger());
			await screen.findByTestId('popup');
			if (how === 'mouse') {
				await userEvent.click(dayOf(at(2024, 6, 15)));
			} else {
				dayOf(at(2024, 6, 15)).focus();
				await userEvent.keyboard('{Enter}');
			}
			await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
			await vi.waitFor(() => expect(trigger()).toHaveFocus());
			expect(changed).not.toHaveBeenCalled();
			expect(trigger()).toHaveTextContent('Sat Jun 15 2024');
		},
	);

	it('does not pick again while Enter is held down', async () => {
		const changed = vi.fn();
		await picker('closeOnSelect (valueChange)="changed($event)"', { changed });
		await userEvent.click(trigger());
		await screen.findByTestId('popup');
		const held = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, repeat: true });
		dayOf(at(2024, 6, 15)).dispatchEvent(held);
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(held.defaultPrevented).toBe(true);
		expect(changed).not.toHaveBeenCalled();
		expect(screen.getByTestId('popup')).toBeInTheDocument();
	});

	it('stays open on the day a required picker has already without closeOnSelect', async () => {
		await picker('required [defaultValue]="date"', { date: at(2024, 6, 15) });
		await userEvent.click(trigger());
		await screen.findByTestId('popup');
		await userEvent.click(dayOf(at(2024, 6, 15)));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(screen.getByTestId('popup')).toBeInTheDocument();
	});

	it('stays open when the pick is canceled, also with closeOnSelect', async () => {
		const cancel = (details: BrnFormControlChangeDetails<Date | null>): void => {
			details.cancel();
		};
		await picker('closeOnSelect (valueChangeDetails)="cancel($event)"', { cancel });
		await userEvent.click(trigger());
		await screen.findByTestId('popup');
		await userEvent.click(dayOf(at(2024, 6, 15)));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(screen.getByTestId('popup')).toBeInTheDocument();
		expect(trigger()).toHaveTextContent('Pick a date');
		expect(dayOf(at(2024, 6, 15))).not.toHaveAttribute('data-selected');
	});

	it('gives the calendar its date, its limits and its lock', async () => {
		const changed = vi.fn();
		const view = await picker(
			'[value]="value" [min]="min" [max]="max" [dateDisabled]="off" [readOnly]="held" (valueChange)="changed($event)"',
			{
				value: at(2024, 6, 12),
				min: at(2024, 6, 5),
				max: at(2024, 6, 25),
				off: at(2024, 6, 14),
				held: false,
				changed,
			},
		);
		await userEvent.click(trigger());
		await screen.findByTestId('popup');
		expect(dayOf(at(2024, 6, 12))).toHaveAttribute('data-selected');
		for (const day of [4, 14, 26]) expect(dayOf(at(2024, 6, day))).toBeDisabled();
		for (const day of [5, 13, 25]) expect(dayOf(at(2024, 6, day))).toBeEnabled();
		await view.rerender({ componentProperties: { held: true }, partialUpdate: true });
		expect(screen.getByTestId('calendar')).toHaveAttribute('data-readonly');
		dayOf(at(2024, 6, 13)).click();
		expect(changed).not.toHaveBeenCalled();
	});
});

describe('the place and the first day of the popup', () => {
	const parts = {
		field: `<input brnDatePickerInput aria-label="Date" style="position: fixed; top: 100px; left: 60px" />`,
		trigger: `<button brnDatePickerTrigger data-testid="trigger" style="position: fixed; top: 100px; left: 20px">open</button>`,
		clear: `<button brnDatePickerClear>clear</button>`,
	};
	const opened = async (inside: string, attributes = '') => {
		const view = await render(
			`<div brnDatePicker #picker="brnDatePicker" [editFormat]="editFormat" [parse]="parse" align="start" ${attributes}>
				${inside}<brn-test-date-popup />
			</div>
			<button (click)="picker.api.open()">from outside</button>`,
			{ imports: datePickerImports, componentProperties: { editFormat, parse } },
		);
		await view.fixture.whenStable();
	};
	const left = (): number => screen.getByTestId('popup').getBoundingClientRect().left;

	it.each([
		['the trigger', parts.clear + parts.trigger, 20],
		['the text field', parts.clear + parts.trigger + parts.field, 60],
	])('is at %s when the api opens it, also after a hidden clear button', async (_name, inside, at) => {
		await opened(inside);
		await userEvent.click(screen.getByRole('button', { name: 'from outside' }));
		await screen.findByTestId('popup');
		await vi.waitFor(() => expect(left()).toBeCloseTo(at, 0));
	});

	it('is at the trigger when it is open from the start', async () => {
		await opened(parts.clear + parts.trigger, 'defaultOpen');
		await screen.findByTestId('popup');
		await vi.waitFor(() => expect(left()).toBeCloseTo(20, 0));
	});

	it('is at the trigger that was pressed when there are two', async () => {
		const other = parts.trigger.replace('left: 20px', 'left: 60px').replace('"trigger"', '"other"');
		await opened(parts.trigger + other);
		expect(screen.getByTestId('other').id).not.toBe(trigger().id);
		await userEvent.click(trigger());
		await screen.findByTestId('popup');
		await vi.waitFor(() => expect(left()).toBeCloseTo(20, 0));
	});

	it('stays at its trigger, which still closes it, when a trigger before it is removed', async () => {
		const first = signal(true);
		const at = (testid: string, x: number): string =>
			`<button brnDatePickerTrigger data-testid="${testid}" style="position: fixed; top: 100px; left: ${x}px">${testid}</button>`;
		await render(
			`<div brnDatePicker align="start">
				@if (first()) { ${at('first', 0)} }
				@if (true) { ${at('trigger', 20)} } @if (true) { ${at('last', 60)} }<brn-test-date-popup />
			</div>`,
			{ imports: datePickerImports, componentProperties: { first } },
		);
		await userEvent.click(trigger());
		await screen.findByTestId('popup');
		const { id } = trigger();
		first.set(false);
		await vi.waitFor(() => expect(screen.queryByTestId('first')).toBeNull());
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(trigger().id).toBe(id);
		expect(left()).toBeCloseTo(20, 0);
		await userEvent.click(trigger());
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
	});

	it('is at the text field when the trigger beside it is pressed', async () => {
		await opened(parts.field + parts.trigger);
		await userEvent.click(trigger());
		await screen.findByTestId('popup');
		await vi.waitFor(() => expect(left()).toBeCloseTo(60, 0));
	});

	it('focuses the typed day when the down arrow opens it over a text that is not committed', async () => {
		await opened(parts.field);
		await userEvent.click(field());
		await userEvent.keyboard('15/08/2023{ArrowDown}');
		await screen.findByTestId('popup');
		await vi.waitFor(() => expect(dayOf(at(2023, 8, 15))).toHaveFocus());
		expect(dayOf(at(2023, 8, 15))).toHaveAttribute('data-selected');
	});
});

describe('a calendar in a date picker', () => {
	it('picks one date, also when the template gives it another mode', async () => {
		const changed = vi.fn();
		await render(
			`<div brnDatePicker (valueChange)="changed($event)">
				<button brnDatePickerTrigger data-testid="trigger">open</button>
				<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
					<div brnCalendarRoot brnDatePickerCalendar mode="range" data-testid="calendar"></div>
				</div>
			</div>`,
			{
				imports: [...datePickerImports, ...BrnCalendarImports, ...BrnPopoverImports],
				componentProperties: { changed },
			},
		);
		await userEvent.click(trigger());
		expect(await screen.findByTestId('calendar')).toHaveAttribute('data-mode', 'single');
	});
});

describe('a date picker in a field', () => {
	const around = (inner: string): string =>
		`<div brnField data-testid="field"><label brnFieldLabel>Day</label>${inner}</div>`;

	it('is touched when focus leaves the picker and not while focus is in its popup', async () => {
		const form = new FormControl<Date | null>(null, Validators.required);
		await picker('[formControl]="form"', { form }, (inner) => `${around(inner)}<button>after</button>`);
		await userEvent.click(trigger());
		await screen.findByTestId('popup');
		await vi.waitFor(() => expect(screen.getByTestId('popup').contains(document.activeElement)).toBe(true));
		expect(form.touched).toBe(false);
		await userEvent.click(dayOf(at(2024, 6, 15)));
		expect(form.touched).toBe(false);
		await userEvent.keyboard('{Escape}');
		await vi.waitFor(() => expect(trigger()).toHaveFocus());
		expect(form.touched).toBe(false);
		screen.getByRole('button', { name: 'after' }).focus();
		expect(form.touched).toBe(true);
		expect(form.value).toEqual(at(2024, 6, 15));
	});

	it.each(['', 'id="day"'])('names the trigger by the label of the field and by its date (%s)', async (id) => {
		const form = new FormControl<Date | null>(null);
		await picker('[formControl]="form"', { form }, (inner) =>
			around(inner.replace('data-testid="trigger"', `data-testid="trigger" ${id}`)),
		);
		const label = screen.getByText<HTMLLabelElement>('Day');
		expect(label.control).toBe(trigger());
		expect(trigger()).toHaveAccessibleName('Day Pick a date');
		await userEvent.click(trigger());
		await screen.findByTestId('popup');
		await userEvent.click(dayOf(at(2024, 6, 15)));
		await vi.waitFor(() => expect(trigger()).toHaveAccessibleName('Day Sat Jun 15 2024'));
		expect(label.control).toBe(trigger());
	});

	it('is not changed by a calendar that shows another date in its popup', async () => {
		const form = new FormControl<Date | null>(at(2024, 6, 15));
		const cancel = (details: BrnFormControlChangeDetails<Date | null>): void => {
			details.cancel();
		};
		await picker('[formControl]="form" (valueChangeDetails)="cancel($event)"', { form, cancel }, around);
		const field = screen.getByTestId('field');
		expect(field).toHaveAttribute('data-filled');
		await userEvent.click(trigger());
		await screen.findByTestId('popup');
		await userEvent.click(dayOf(at(2024, 6, 15)));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(field).toHaveAttribute('data-filled');
		expect(field).not.toHaveAttribute('data-dirty');
		await userEvent.keyboard('{Escape}');
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
		expect(field).toHaveAttribute('data-filled');
	});
});
