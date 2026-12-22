import { signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { BrnJalaliDateAdapter, provideDateAdapter, provideHijriDateAdapter } from '@spartan-ng/brain/date-time';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { BrnFormControl, type BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BRN_DATE_PICKER_PARSE_MISSING, provideBrnDatePickerConfig } from '../index';
import { at, datePickerImports, editFormat, field, parse } from './brn-date-picker-host.test';

const may = at(2024, 5, 20);

async function typed(text: string): Promise<void> {
	field().focus();
	await new Promise((resolve) => setTimeout(resolve));
	await userEvent.fill(field(), text);
}

async function left(): Promise<void> {
	field().blur();
	await new Promise((resolve) => setTimeout(resolve));
}

async function picker(
	attributes: string,
	properties: object = {},
	providers: ReturnType<typeof provideBrnDatePickerConfig>[] = [],
) {
	const view = await render(
		`<div brnDatePicker [editFormat]="editFormat" [parse]="parse" ${attributes}>
			<input brnDatePickerInput aria-label="Date" />
			<button brnDatePickerClear aria-label="Clear date"></button>
			<brn-date-picker-inputs />
			<brn-test-date-popup />
		</div>`,
		{
			imports: [...datePickerImports, ReactiveFormsModule],
			providers,
			componentProperties: { editFormat, parse, ...properties },
		},
	);
	await view.fixture.whenStable();
	return view;
}

describe('the owner of the date and an invalid text', () => {
	it('shows the kept date when the owner takes note of the clear and keeps its date', async () => {
		const changed = vi.fn();
		await picker('[value]="may" (valueChange)="changed($event)"', { may, changed });
		await typed('nope');
		await left();
		expect(changed).toHaveBeenCalledExactlyOnceWith(null);
		await vi.waitFor(() => expect(field()).toHaveValue(may.toDateString()));
	});

	it('keeps the text when the owner writes the clear back', async () => {
		const value = signal<Date | null>(may);
		await picker('[value]="value()" (valueChange)="value.set($event)"', { value });
		await typed('nope');
		await left();
		await vi.waitFor(() => expect(value()).toBeNull());
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(field()).toHaveValue('nope');
	});

	it('keeps the text and empties the form control', async () => {
		const form = new FormControl<Date | null>(may);
		await picker('[formControl]="form"', { form });
		await typed('nope');
		await left();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(form.value).toBeNull();
		expect(form.touched).toBe(true);
		expect(field()).toHaveValue('nope');
	});

	it('shows the kept date when the change is canceled', async () => {
		const cancel = (details: BrnFormControlChangeDetails<Date | null>): void => {
			details.cancel();
		};
		await picker('[defaultValue]="may" (valueChangeDetails)="cancel($event)"', { may, cancel });
		await typed('nope');
		await left();
		await vi.waitFor(() => expect(field()).toHaveValue(may.toDateString()));
	});

	it('keeps a typed date that the owner refuses while there is no date', async () => {
		const cancel = (details: BrnFormControlChangeDetails<Date | null>): void => {
			details.cancel();
		};
		await picker('(valueChangeDetails)="cancel($event)"', { cancel });
		await typed('15/06/2024');
		await left();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(field()).toHaveValue('15/06/2024');
	});

	it('keeps an invalid text when the form is reset over it, as 1.x', async () => {
		const form = new FormControl<Date | null>(null);
		await picker('[formControl]="form"', { form });
		await typed('nope');
		await left();
		form.reset();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(field()).toHaveValue('nope');
	});
});

describe('a typed text and a typed time', () => {
	it('is announced as invalid while the field shows a text that is not its date', async () => {
		await picker('');
		expect(field()).not.toHaveAttribute('aria-invalid');
		await typed('nope');
		expect(field()).not.toHaveAttribute('aria-invalid');
		await left();
		await vi.waitFor(() => expect(field()).toHaveAttribute('aria-invalid', 'true'));
		expect(field()).toHaveAttribute('data-rejected');
		expect(field()).toHaveAttribute('data-matches-spartan-invalid', 'true');
		await typed('15/06/2024');
		await left();
		await vi.waitFor(() => expect(field()).not.toHaveAttribute('aria-invalid'));
		expect(field()).not.toHaveAttribute('data-rejected');
	});

	const jalali = (attributes: string) =>
		render(`<div brnDatePicker ${attributes}><input brnDatePickerInput aria-label="Date" /></div>`, {
			imports: datePickerImports,
			providers: [provideDateAdapter(BrnJalaliDateAdapter)],
			componentProperties: { nothing: () => null },
		});

	it('asks for a parse function when the date adapter has dates of its own', async () => {
		await expect(jalali('')).rejects.toThrow(BRN_DATE_PICKER_PARSE_MISSING);
	});

	it.each([
		['1900-01-01', 'refuse'],
		['2100-01-01', 'refuse'],
		['1900-01-01', 'accept'],
	] as const)('refuses a typed date its calendar does not have (%s, %s)', async (text, outOfRange) => {
		const changed = vi.fn();
		await render(
			`<div brnDatePicker [parse]="parse" (valueChange)="changed($event)"><input brnDatePickerInput aria-label="Date" /></div>`,
			{
				imports: datePickerImports,
				providers: [...provideHijriDateAdapter(), provideBrnDatePickerConfig({ outOfRange })],
				componentProperties: { changed, parse: (day: string) => new Date(`${day}T00:00:00`) },
			},
		);
		await typed(text);
		await left();
		await vi.waitFor(() => expect(field()).toHaveAttribute('data-rejected'));
		expect(changed).not.toHaveBeenCalled();
		await typed('2025-06-15');
		await left();
		expect(changed).toHaveBeenCalledExactlyOnceWith(new Date(2025, 5, 15));
	});

	it('takes the parse function of such an adapter', async () => {
		await jalali('[parse]="nothing"');
		expect(field()).toHaveValue('');
	});

	it('is not both valid and refused', async () => {
		const form = new FormControl<Date | null>(null);
		await render(
			`<div brnField validationMode="onBlur"><div brnDatePicker [formControl]="form" [parse]="parse">
				<input brnDatePickerInput aria-label="Date" />
			</div></div>`,
			{
				imports: [...datePickerImports, ...BrnFieldImports, ReactiveFormsModule],
				componentProperties: { form, parse },
			},
		);
		await typed('15/06/2024');
		await left();
		await vi.waitFor(() => expect(field()).toHaveAttribute('data-valid'));
		await typed('nope');
		await left();
		await vi.waitFor(() => expect(field()).toHaveAttribute('data-rejected'));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(field()).not.toHaveAttribute('data-valid');
	});

	it('leaves the edit format and a half typed text when the control is disabled under it, also without a blur', async () => {
		const form = new FormControl<Date | null>(may);
		await picker('[formControl]="form"', { form });
		field().addEventListener(
			'blur',
			(event) => {
				event.stopImmediatePropagation();
			},
			{ capture: true },
		);
		field().focus();
		await vi.waitFor(() => expect(field()).toHaveValue('20/05/2024'));
		form.disable();
		await vi.waitFor(() => expect(field()).toHaveValue(may.toDateString()));
		form.enable();
		await vi.waitFor(() => expect(field()).toBeEnabled());
		expect(field()).toHaveValue(may.toDateString());
		await typed('15/0');
		form.disable();
		await vi.waitFor(() => expect(field()).toHaveValue(may.toDateString()));
		expect(form.value).toEqual(may);
	});

	it('drops a half typed text when only the field is disabled, and never commits it', async () => {
		const off = signal(false);
		const changed = vi.fn();
		await render(
			`<div brnDatePicker [defaultValue]="may" [parse]="parse" (valueChange)="changed($event)">
				<input brnDatePickerInput aria-label="Date" [disabled]="off()" />
			</div>`,
			{ imports: datePickerImports, componentProperties: { may, parse, off, changed } },
		);
		await typed('15/0');
		off.set(true);
		await vi.waitFor(() => expect(field()).toBeDisabled());
		await vi.waitFor(() => expect(field()).toHaveValue(may.toDateString()));
		off.set(false);
		await vi.waitFor(() => expect(field()).toBeEnabled());
		field().focus();
		await left();
		expect(changed).not.toHaveBeenCalled();
	});

	it('asks a parent that refuses a typed date once when the down arrow opens the calendar', async () => {
		const asked = vi.fn((details: BrnFormControlChangeDetails<Date | null>) => {
			details.cancel();
		});
		await picker('[value]="may" (valueChangeDetails)="asked($event)"', { may, asked });
		await typed('15/06/2024');
		await userEvent.keyboard('{ArrowDown}');
		await screen.findByTestId('popup');
		await vi.waitFor(() => expect(field()).not.toHaveFocus());
		await vi.waitFor(() => expect(field()).toHaveValue(may.toDateString()));
		expect(asked).toHaveBeenCalledOnce();
	});

	it('stays invalid when the field is visited again, until the text changes', async () => {
		await picker('');
		await typed('nope');
		await left();
		await vi.waitFor(() => expect(field()).toHaveAttribute('data-rejected'));
		field().focus();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(field()).toHaveAttribute('aria-invalid', 'true');
		await userEvent.keyboard('{End}s');
		await vi.waitFor(() => expect(field()).not.toHaveAttribute('aria-invalid'));
		await userEvent.keyboard('{Enter}');
		await vi.waitFor(() => expect(field()).toHaveAttribute('aria-invalid', 'true'));
		expect(field()).toHaveValue('nopes');
	});

	it('takes another time on the same day', async () => {
		const changed = vi.fn();
		const hours = (date: Date): string => `${date.getHours()}:00`;
		const parseHours = (text: string): Date => new Date(2024, 5, 15, Number.parseInt(text, 10));
		await render(
			`<div brnDatePicker [defaultValue]="ten" [editFormat]="hours" [displayFormat]="hours" [parse]="parseHours" (valueChange)="changed($event)">
				<input brnDatePickerInput aria-label="Date" />
			</div>`,
			{ imports: datePickerImports, componentProperties: { ten: parseHours('10'), hours, parseHours, changed } },
		);
		await typed('11:00');
		await left();
		expect(changed).toHaveBeenCalledExactlyOnceWith(parseHours('11'));
		await vi.waitFor(() => expect(field()).toHaveValue('11:00'));
	});

	it('is the target of the label of a field, by its own id', async () => {
		await render(
			`<div brnField><label brnFieldLabel>Day</label><div brnDatePicker>
				<input brnDatePickerInput id="typed-day" /><button brnDatePickerTrigger id="open-day">open</button>
			</div></div>`,
			{ imports: [...datePickerImports, ...BrnFieldImports] },
		);
		await vi.waitFor(() => expect(screen.getByText<HTMLLabelElement>('Day').control).toBe(field()));
		expect(field()).toHaveAccessibleName('Day');
		expect(screen.getByRole('button')).toHaveAccessibleName('open');
	});
});

describe('a typed date outside the allowed days', () => {
	const june = at(2024, 6, 15);

	it.each([
		{ limit: 'min', attributes: '[min]="day"', day: at(2024, 6, 16) },
		{ limit: 'max', attributes: '[max]="day"', day: at(2024, 6, 14) },
		{ limit: 'dateDisabled', attributes: '[dateDisabled]="day"', day: june },
	])('is refused by default and its text stays: $limit', async ({ attributes, day }) => {
		const changed = vi.fn();
		await picker(`${attributes} (valueChange)="changed($event)"`, { day, changed });
		await typed('15/06/2024');
		await left();
		expect(changed).not.toHaveBeenCalled();
		expect(field()).toHaveValue('15/06/2024');
	});

	it('is taken with outOfRange accept in the config, as 1.x', async () => {
		const changed = vi.fn();
		await picker('[min]="day" (valueChange)="changed($event)"', { day: at(2024, 6, 16), changed }, [
			provideBrnDatePickerConfig({ outOfRange: 'accept' }),
		]);
		await typed('15/06/2024');
		await left();
		expect(changed).toHaveBeenCalledExactlyOnceWith(june);
		expect(field()).toHaveValue(june.toDateString());
	});

	it('takes the first and the last allowed day', async () => {
		const changed = vi.fn();
		await picker('[min]="june" [max]="june" (valueChange)="changed($event)"', { june, changed });
		await typed('15/06/2024');
		await left();
		expect(changed).toHaveBeenCalledExactlyOnceWith(june);
	});
});

describe('the keys and buttons of the field', () => {
	it('commits on Enter and never submits the form', async () => {
		const submitted = vi.fn((event: Event) => {
			event.preventDefault();
		});
		const changed = vi.fn();
		await render(
			`<form (submit)="submitted($event)">
				<div brnDatePicker name="day" [editFormat]="editFormat" [parse]="parse" (valueChange)="changed($event)">
					<input brnDatePickerInput aria-label="Date" />
					<brn-date-picker-inputs />
				</div>
				<button>Save</button>
			</form>`,
			{ imports: datePickerImports, componentProperties: { submitted, changed, editFormat, parse } },
		);
		await typed('15/06/2024');
		await userEvent.keyboard('{Enter}');
		await userEvent.keyboard('{Enter}');
		expect(changed).toHaveBeenCalledExactlyOnceWith(at(2024, 6, 15));
		expect(submitted).not.toHaveBeenCalled();
		const form = document.querySelector('form');
		if (form === null) throw new Error('no form');
		expect(new FormData(form).getAll('day')).toEqual(['2024-06-15']);
	});

	it('opens the popup with the down arrow, and with a press only when openOnClick is set', async () => {
		const open = signal(false);
		await picker('[openOnClick]="open()"', { open });
		await userEvent.click(field());
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(screen.queryByTestId('popup')).toBeNull();
		await userEvent.keyboard('{ArrowDown}');
		await screen.findByTestId('popup');
		await userEvent.keyboard('{Escape}');
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
		open.set(true);
		await userEvent.click(field());
		await screen.findByTestId('popup');
	});

	it('clears the date, moves focus to the field and hides the button', async () => {
		const changed = vi.fn();
		await picker('[defaultValue]="may" (valueChange)="changed($event)"', { may, changed });
		const clear = screen.getByRole('button', { name: 'Clear date' });
		await userEvent.click(clear);
		expect(changed).toHaveBeenCalledExactlyOnceWith(null);
		expect(field()).toHaveValue('');
		expect(field()).toHaveFocus();
		await vi.waitFor(() => expect(clear).toHaveAttribute('hidden'));
	});

	it('leaves a read-only and a disabled date alone', async () => {
		const changed = vi.fn();
		const off = signal(false);
		await picker('[defaultValue]="may" [readOnly]="true" [disabled]="off()" (valueChange)="changed($event)"', {
			may,
			changed,
			off,
		});
		field().focus();
		await userEvent.keyboard('{ArrowDown}');
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(screen.queryByTestId('popup')).toBeNull();
		expect(field()).toHaveAttribute('readonly');
		expect(screen.getByRole('button', { name: 'Clear date' })).toBeDisabled();
		off.set(true);
		await vi.waitFor(() => expect(field()).toBeDisabled());
		expect(changed).not.toHaveBeenCalled();
	});
});

describe('the caret of the field', () => {
	it('stays where the user puts it between an edit and the render of that edit', async () => {
		await picker('');
		field().focus();
		field().value = '15/06/2024';
		field().dispatchEvent(new InputEvent('input', { bubbles: true }));
		field().setSelectionRange(0, 0);
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		expect(field().selectionStart).toBe(0);
		await userEvent.keyboard('9');
		expect(field()).toHaveValue('915/06/2024');
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		expect(field().selectionStart).toBe(1);
	});
});

describe('the answer to a proposal of the field', () => {
	it.each([
		{ owner: 'itself', attributes: '', outcome: 'emitted' },
		{ owner: 'a value input', attributes: '[value]="null"', outcome: 'emitted' },
		{ owner: 'a form control', attributes: '[formControl]="form"', outcome: 'emitted' },
		{ owner: 'a canceled change', attributes: '(valueChangeDetails)="$event.cancel()"', outcome: 'refused' },
		{ owner: 'an equal date', attributes: '[defaultValue]="may"', outcome: 'equal' },
	])('comes before the proposal returns: $owner', async ({ attributes, outcome }) => {
		const view = await picker(attributes, { may, form: new FormControl<Date | null>(null) });
		const control = view.fixture.debugElement
			.query(By.directive(BrnFormControl))
			.injector.get<BrnFormControl<Date | null>>(BrnFormControl);
		const settle = vi.fn();
		control.propose(may, 'input-change', new Event('blur'), settle);
		expect(settle).toHaveBeenCalledExactlyOnceWith(outcome);
	});
});
