import { signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import type { BrnCalendarValue } from '@spartan-ng/brain/calendar-next';
import { BrnFieldImports, BrnForm } from '@spartan-ng/brain/field-next';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnDatePicker, provideBrnDatePickerConfig } from '../index';
import { at, datePickerImports, dayOf, editFormat, field, parse } from './brn-date-picker-host.test';

const june = (day: number): Date => at(2024, 6, day);

async function picker(
	attributes = '',
	properties: object = {},
	providers: ReturnType<typeof provideBrnDatePickerConfig>[] = [],
) {
	const changed = vi.fn();
	const view = await render(
		`<form>
			<div brnDatePicker mode="multiple" name="days" [editFormat]="editFormat" [parse]="parse"
				(valueChange)="changed($event)" ${attributes}>
				<input brnDatePickerInput aria-label="Dates" />
				<button brnDatePickerClear aria-label="Clear"></button>
				<button brnDatePickerTrigger data-testid="trigger"><brn-date-picker-value placeholder="Pick dates" /></button>
				<brn-date-picker-inputs /><brn-test-date-popup />
			</div>
			<button>Save</button>
		</form>`,
		{ imports: datePickerImports, providers, componentProperties: { changed, editFormat, parse, ...properties } },
	);
	await view.fixture.whenStable();
	return { view, changed };
}

const typed = async (text: string): Promise<void> => {
	await userEvent.click(field());
	await userEvent.fill(field(), text);
	field().blur();
	await new Promise((resolve) => setTimeout(resolve, 50));
};
const submitted = (): FormDataEntryValue[] => {
	const form = document.querySelector('form');
	if (form === null) throw new Error('no form');
	return new FormData(form).getAll('days');
};
const open = async (): Promise<void> => {
	await userEvent.click(screen.getByTestId('trigger'));
	await screen.findByTestId('popup');
};

describe('a date picker of several dates', () => {
	it('adds each picked day, takes it back when it is pressed again and submits every day', async () => {
		const { changed } = await picker();
		await open();
		await userEvent.click(dayOf(june(15)));
		await userEvent.click(dayOf(june(17)));
		await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith([june(15), june(17)]));
		await vi.waitFor(() => expect(submitted()).toEqual(['2024-06-15', '2024-06-17']));
		expect(screen.getByTestId('trigger')).toHaveTextContent('Sat Jun 15 2024, Mon Jun 17 2024');
		await userEvent.click(dayOf(june(15)));
		await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith([june(17)]));
		await userEvent.click(dayOf(june(17)));
		await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith([]));
		await vi.waitFor(() => expect(screen.getByTestId('trigger')).toHaveTextContent('Pick dates'));
		expect(submitted()).toEqual([]);
	});

	it('stays open with closeOnSelect when a press adds no date to a full list', async () => {
		await picker('closeOnSelect minSelected="2" maxSelected="2" [defaultValue]="dates"', {
			dates: [june(15), june(17), june(18)],
		});
		await open();
		for (const day of [18, 15]) {
			await userEvent.click(dayOf(june(day)));
			await new Promise((resolve) => setTimeout(resolve, 50));
			expect(screen.getByTestId('popup')).toBeInTheDocument();
		}
		expect(submitted()).toEqual(['2024-06-15', '2024-06-17']);
	});

	it('gives its dates as a list, empty before the first one', async () => {
		const { view } = await picker();
		const { dates } = view.fixture.debugElement
			.query(By.directive(BrnDatePicker))
			.injector.get<BrnDatePicker<Date>>(BrnDatePicker);
		expect(dates()).toEqual([]);
		await open();
		await userEvent.click(dayOf(june(15)));
		await vi.waitFor(() => expect(dates()).toEqual([june(15)]));
	});

	it('follows a form control: its list, a reset and disabled', async () => {
		const days = new FormControl<Date[]>([june(15), june(17)], { nonNullable: true });
		await render(
			`<form><div brnDatePicker mode="multiple" name="days" [formControl]="days">
				<button brnDatePickerTrigger data-testid="trigger"><brn-date-picker-value placeholder="Pick dates" /></button>
				<brn-date-picker-inputs /><brn-test-date-popup />
			</div></form>`,
			{ imports: [...datePickerImports, ReactiveFormsModule], componentProperties: { days } },
		);
		await open();
		await userEvent.click(dayOf(june(17)));
		await vi.waitFor(() => expect(days.value).toEqual([june(15)]));
		await vi.waitFor(() => expect(submitted()).toEqual(['2024-06-15']));
		days.reset();
		await vi.waitFor(() => expect(submitted()).toEqual(['2024-06-15', '2024-06-17']));
		days.disable();
		await vi.waitFor(() => expect(submitted()).toEqual([]));
		days.enable();
		days.setValue([]);
		await vi.waitFor(() => expect(screen.getByTestId('trigger')).toHaveTextContent('Pick dates'));
	});

	it('gives a brnForm the list of its days', async () => {
		const sent = vi.fn();
		const view = await render(
			`<form brnForm (formSubmit)="sent($event.values)">
				<div brnField name="days">
					<div brnDatePicker mode="multiple" [defaultValue]="dates"><brn-date-picker-inputs /></div>
				</div>
				<button>Save</button>
			</form>`,
			{
				imports: [...datePickerImports, ...BrnFieldImports, BrnForm],
				componentProperties: { sent, dates: [june(15), june(17)] },
			},
		);
		await view.fixture.whenStable();
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));
		await vi.waitFor(() => expect(sent).toHaveBeenCalledExactlyOnceWith({ days: ['2024-06-15', '2024-06-17'] }));
	});

	it('closes at the last date it can take with closeOnSelect, and not before', async () => {
		await picker('closeOnSelect maxSelected="2"');
		await open();
		await userEvent.click(dayOf(june(15)));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(screen.getByTestId('popup')).toBeInTheDocument();
		await userEvent.click(dayOf(june(17)));
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
	});

	it('stays open after every pick with closeOnSelect and no maximum', async () => {
		await picker('closeOnSelect');
		await open();
		await userEvent.click(dayOf(june(15)));
		await userEvent.click(dayOf(june(17)));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(screen.getByTestId('popup')).toBeInTheDocument();
	});

	it('gives the calendar its smallest and largest number of dates', async () => {
		const { changed } = await picker('minSelected="1" maxSelected="2" [defaultValue]="days"', { days: [june(15)] });
		await open();
		await userEvent.click(dayOf(june(15)));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(changed).not.toHaveBeenCalled();
		await userEvent.click(dayOf(june(17)));
		await userEvent.click(dayOf(june(18)));
		await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith([june(18)]));
	});

	it('refuses too few and too many typed dates and shows no refused text over the dates it kept', async () => {
		const { changed } = await picker('minSelected="2" maxSelected="2"');
		await typed('15/06/2024');
		expect(changed).not.toHaveBeenCalled();
		expect(field()).toHaveValue('15/06/2024');
		expect(field()).toHaveAttribute('data-rejected');
		await typed('15/06/2024, 17/06/2024');
		expect(changed).toHaveBeenLastCalledWith([june(15), june(17)]);
		await typed('15/06/2024, 17/06/2024, 18/06/2024');
		expect(changed).toHaveBeenLastCalledWith([]);
		expect(field()).toHaveValue('15/06/2024, 17/06/2024, 18/06/2024');
	});

	it('shows the dates its owner kept when the owner refuses the end of a refused text', async () => {
		const kept = (details: BrnFormControlChangeDetails<BrnCalendarValue<Date>>): void => {
			details.cancel();
		};
		await picker('maxSelected="2" [value]="days" (valueChangeDetails)="kept($event)"', {
			days: [june(15), june(17)],
			kept,
		});
		await typed('15/06/2024, 17/06/2024, 18/06/2024');
		expect(field()).toHaveValue('Sat Jun 15 2024, Mon Jun 17 2024');
		expect(field()).not.toHaveAttribute('data-rejected');
	});

	it('takes any number of typed dates when the config accepts what is out of range', async () => {
		const { changed } = await picker('maxSelected="1"', {}, [provideBrnDatePickerConfig({ outOfRange: 'accept' })]);
		await typed('15/06/2024, 17/06/2024');
		expect(changed).toHaveBeenCalledExactlyOnceWith([june(15), june(17)]);
	});

	it('joins and splits with separators of its own', async () => {
		const { changed } = await picker('displaySeparator=" and " editSeparator="; "');
		await typed('15/06/2024; 17/06/2024');
		expect(changed).toHaveBeenCalledExactlyOnceWith([june(15), june(17)]);
		await vi.waitFor(() => expect(field()).toHaveValue('Sat Jun 15 2024 and Mon Jun 17 2024'));
		field().focus();
		await vi.waitFor(() => expect(field()).toHaveValue('15/06/2024; 17/06/2024'));
	});

	it('takes a separator from the config, which can leave out the other modes', async () => {
		await picker('[defaultValue]="days"', { days: [june(15), june(17)] }, [
			provideBrnDatePickerConfig({ displaySeparator: { multiple: ' + ' }, editSeparator: { multiple: '; ' } }),
		]);
		expect(field()).toHaveValue('Sat Jun 15 2024 + Mon Jun 17 2024');
		field().focus();
		await vi.waitFor(() => expect(field()).toHaveValue('15/06/2024; 17/06/2024'));
	});

	it('uses the default separator when the config names none for its mode', async () => {
		await picker('[defaultValue]="days"', { days: [june(15), june(17)] }, [
			provideBrnDatePickerConfig({ displaySeparator: {} }),
		]);
		expect(field()).toHaveValue('Sat Jun 15 2024, Mon Jun 17 2024');
	});

	it('shows the list its owner made of the picked dates', async () => {
		const days = signal([june(17)]);
		const sorted = (picked: readonly Date[]): void => {
			days.set([...picked].sort((a, b) => a.getTime() - b.getTime()));
		};
		await picker('[value]="days()" (valueChange)="sorted($event)"', { days, sorted });
		await open();
		await userEvent.click(dayOf(june(15)));
		await vi.waitFor(() => expect(submitted()).toEqual(['2024-06-15', '2024-06-17']));
		expect(screen.getByTestId('trigger')).toHaveTextContent('Sat Jun 15 2024, Mon Jun 17 2024');
	});

	it('shows and submits nothing for one date, and replaces it with a list at the next pick', async () => {
		const { changed } = await picker('[defaultValue]="day"', { day: june(15) });
		expect(screen.getByTestId('trigger')).toHaveTextContent('Pick dates');
		expect(submitted()).toEqual([]);
		await open();
		await userEvent.click(dayOf(june(17)));
		await vi.waitFor(() => expect(changed).toHaveBeenCalledExactlyOnceWith([june(17)]));
	});

	it('empties to no dates with the clear button', async () => {
		const { changed } = await picker('[defaultValue]="days"', { days: [june(15), june(17)] });
		await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
		expect(changed).toHaveBeenCalledExactlyOnceWith([]);
		await vi.waitFor(() => expect(field()).toHaveValue(''));
	});

	it('is an error when a date in the edit format has the separator', async () => {
		const long = (date: Date): string => `June ${date.getDate()}, 2024`;
		await expect(picker('[editFormat]="long"', { long })).rejects.toThrow(
			/editFormat writes "June \d+, 2024".*splits at ",".*Fix: set `editSeparator`/,
		);
	});

	it('blocks a native form while a required one has no dates', async () => {
		await picker('required');
		const form = document.querySelector('form');
		expect(form?.checkValidity()).toBe(false);
		await typed('15/06/2024, 17/06/2024');
		await vi.waitFor(() => expect(form?.checkValidity()).toBe(true));
	});

	it('is an error when a later edit format has the separator', async () => {
		const errors: string[] = [];
		const caught = (event: ErrorEvent): void => {
			errors.push(event.message);
			event.preventDefault();
			event.stopImmediatePropagation();
		};
		window.addEventListener('error', caught, { capture: true });
		try {
			const format = signal(editFormat);
			const { view } = await picker('[editFormat]="format()" [defaultValue]="days"', { format, days: [june(15)] });
			field().focus();
			await vi.waitFor(() => expect(field()).toHaveValue('15/06/2024'));
			format.set((date) => `June ${date.getDate()}, 2024`);
			expect(() => view.fixture.detectChanges()).toThrow(/editFormat writes "June 15, 2024"/);
		} finally {
			window.removeEventListener('error', caught, { capture: true });
		}
	});
});

describe('a date picker whose mode changes', () => {
	it('reads the value of the new mode', async () => {
		const mode = signal<'single' | 'multiple'>('single');
		const value = signal<Date | Date[]>(june(15));
		const view = await render(
			`<form><div brnDatePicker [mode]="mode()" name="days" [value]="value()">
				<button brnDatePickerTrigger data-testid="trigger"><brn-date-picker-value placeholder="Pick dates" /></button>
				<brn-date-picker-inputs />
			</div></form>`,
			{ imports: datePickerImports, componentProperties: { mode, value } },
		);
		await view.fixture.whenStable();
		expect(submitted()).toEqual(['2024-06-15']);
		mode.set('multiple');
		await view.fixture.whenStable();
		expect(submitted()).toEqual([]);
		value.set([june(15), june(17)]);
		await view.fixture.whenStable();
		expect(submitted()).toEqual(['2024-06-15', '2024-06-17']);
		expect(screen.getByTestId('trigger')).toHaveTextContent('Sat Jun 15 2024, Mon Jun 17 2024');
	});
});

describe('the formats of the app', () => {
	it.each([
		['single', undefined],
		['single', 'Asia/Tokyo'],
		['multiple', undefined],
		['multiple', 'Asia/Tokyo'],
	])('get the date and nothing else (%s, time zone %s)', async (mode, timeZone) => {
		const display = vi.fn((date: Date) => date.toDateString());
		const edit = vi.fn((date: Date) => date.toDateString());
		const value = mode === 'single' ? june(15) : [june(15), june(17)];
		await render(
			`<div brnDatePicker [mode]="mode" [timeZone]="timeZone" [displayFormat]="display" [editFormat]="edit" [defaultValue]="value">
				<input brnDatePickerInput aria-label="Dates" />
			</div>`,
			{ imports: datePickerImports, componentProperties: { mode, timeZone, display, edit, value } },
		);
		expect(display).toHaveBeenCalled();
		edit.mockClear();
		field().focus();
		await vi.waitFor(() => expect(edit).toHaveBeenCalled());
		for (const call of [...display.mock.calls, ...edit.mock.calls]) expect(call).toEqual([expect.any(Date)]);
	});
});
