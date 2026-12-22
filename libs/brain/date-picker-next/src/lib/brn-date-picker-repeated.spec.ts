import { By } from '@angular/platform-browser';
import { BrnFormControl } from '@spartan-ng/brain/form-control-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnDatePickerCalendar } from '../index';
import { at, datePickerImports, dayOf, editFormat, field, parse } from './brn-date-picker-host.test';

const may = at(2024, 5, 20);

async function picker(attributes: string, value: Date | null = null) {
	const changed = vi.fn();
	const view = await render(
		`<div brnDatePicker [editFormat]="editFormat" [parse]="parse" [value]="value" (valueChange)="changed($event)" ${attributes}>
			<input brnDatePickerInput aria-label="Date" />
			<button brnDatePickerTrigger data-testid="trigger">Open</button>
			<brn-date-picker-inputs />
			<brn-test-date-popup />
		</div>`,
		{ imports: datePickerImports, componentProperties: { editFormat, parse, changed, value } },
	);
	await view.fixture.whenStable();
	const control = view.fixture.debugElement
		.query(By.directive(BrnFormControl))
		.injector.get<BrnFormControl<Date | null>>(BrnFormControl);
	return { changed, control, view };
}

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
		const calendar = view.fixture.debugElement
			.query(By.directive(BrnDatePickerCalendar))
			.injector.get<BrnFormControl<Date | null>>(BrnFormControl);
		const calendarChanged = vi.fn();
		calendar.valueChange.subscribe(calendarChanged);
		control.propose(at(2024, 6, 15), 'input-change', new Event('blur'));
		dayOf(at(2024, 6, 15)).click();
		expect(changed).toHaveBeenCalledExactlyOnceWith(at(2024, 6, 15));
		expect(calendarChanged).not.toHaveBeenCalled();
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
	});
});
