import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { at, datePickerImports, dayOf } from './brn-date-picker-host.test';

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

	it('is named by the label of the field, and the calendar is not', async () => {
		const form = new FormControl<Date | null>(null);
		await picker('[formControl]="form"', { form }, around);
		expect(screen.getByText('Day').getAttribute('for')).toBe(trigger().id);
		await userEvent.click(trigger());
		await screen.findByTestId('popup');
		expect(screen.getByTestId('calendar')).not.toHaveAttribute('aria-labelledby');
		await userEvent.click(dayOf(at(2024, 6, 15)));
		expect(screen.getByText('Day').getAttribute('for')).toBe(trigger().id);
		expect(screen.getByTestId('field')).toHaveAttribute('data-dirty');
	});
});
