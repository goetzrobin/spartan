import { By } from '@angular/platform-browser';
import { BrnFormControl, type BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnDatePickerCalendar } from '../index';
import { at, datePickerImports, dayOf, editFormat, field, parse } from './brn-date-picker-host.test';

const may = at(2024, 5, 20);

async function picker(attributes: string, value: Date | null = null, cancels = false) {
	const changed = vi.fn();
	const asked = vi.fn((details: BrnFormControlChangeDetails<Date | null>) => {
		if (cancels) details.cancel();
	});
	const view = await render(
		`<div brnDatePicker [editFormat]="editFormat" [parse]="parse" [value]="value" (valueChange)="changed($event)" (valueChangeDetails)="asked($event)" ${attributes}>
			<input brnDatePickerInput aria-label="Date" />
			<button brnDatePickerTrigger data-testid="trigger">Open</button>
			<brn-date-picker-inputs />
			<brn-test-date-popup />
		</div>`,
		{ imports: datePickerImports, componentProperties: { editFormat, parse, changed, asked, value } },
	);
	await view.fixture.whenStable();
	const control = view.fixture.debugElement
		.query(By.directive(BrnFormControl))
		.injector.get<BrnFormControl<Date | null>>(BrnFormControl);
	return { changed, asked, control, view };
}

function watchCalendar(view: Awaited<ReturnType<typeof picker>>['view']) {
	const calendar = view.fixture.debugElement
		.query(By.directive(BrnDatePickerCalendar))
		.injector.get<BrnFormControl<Date | null>>(BrnFormControl);
	const changed = vi.fn();
	calendar.valueChange.subscribe(changed);
	return changed;
}

describe('the change the calendar in the popup reports', () => {
	it.each([
		{ pick: 'a taken pick once', cancels: false, reported: [[at(2024, 6, 15)]] },
		{ pick: 'no canceled pick', cancels: true, reported: [] },
	])('is that of the picker: $pick', async ({ cancels, reported }) => {
		const { changed, asked, view } = await picker('', null, cancels);
		await userEvent.click(screen.getByTestId('trigger'));
		await screen.findByTestId('popup');
		const calendarChanged = watchCalendar(view);
		await userEvent.click(dayOf(at(2024, 6, 15)));
		expect(asked).toHaveBeenCalledOnce();
		expect(calendarChanged.mock.calls).toEqual(reported);
		expect(changed.mock.calls).toEqual(reported);
	});
});

describe('a date the owner was asked for and has not answered yet', () => {
	it('is told as repeated and is not reported twice', async () => {
		const { changed, control } = await picker('');
		const settle = vi.fn();
		control.propose(may, 'input-change', new Event('blur'), settle);
		control.propose(may, 'input-change', new Event('blur'), settle);
		expect(settle.mock.calls).toEqual([['emitted'], ['repeated']]);
		expect(changed).toHaveBeenCalledExactlyOnceWith(may);
	});

	it('counts as taken when Enter clears it again, so the field shows the date the owner keeps', async () => {
		const april = at(2024, 4, 3);
		const { changed, control } = await picker('', april);
		field().focus();
		await userEvent.fill(field(), 'nope');
		control.propose(null, 'input-change', new Event('blur'));
		field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
		expect(changed).toHaveBeenCalledExactlyOnceWith(null);
		await vi.waitFor(() => expect(field()).toHaveValue(editFormat(april)));
		expect(field()).toHaveFocus();
	});

	it('counts as taken when a day gives it again, so closeOnSelect closes the popup', async () => {
		const { changed, control, view } = await picker('closeOnSelect');
		await userEvent.click(screen.getByTestId('trigger'));
		await screen.findByTestId('popup');
		const calendarChanged = watchCalendar(view);
		control.propose(at(2024, 6, 15), 'input-change', new Event('blur'));
		dayOf(at(2024, 6, 15)).click();
		expect(changed).toHaveBeenCalledExactlyOnceWith(at(2024, 6, 15));
		expect(calendarChanged).not.toHaveBeenCalled();
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
	});
});
