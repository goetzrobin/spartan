import { ChangeDetectionStrategy, Component, Directive, inject, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BRN_FIELD, BRN_FIELD_ITEM, BRN_LABELABLE, BrnFieldImports } from '@spartan-ng/brain/field-next';
import {
	BRN_FORM_CONTROL,
	BrnFormControl,
	type BrnFormControlRef,
	provideBrnFormControl,
} from '@spartan-ng/brain/form-control-next';
import { render, screen } from '@testing-library/angular';
import { BrnCalendarImports } from '../index';
import { at, dayButton, one } from './brn-calendar-host.test';

@Directive({
	selector: '[brnTestOutsideField]',
	providers: [
		{ provide: BRN_FIELD, useValue: null },
		{ provide: BRN_FIELD_ITEM, useValue: null },
		{ provide: BRN_LABELABLE, useValue: null },
	],
})
class BrnTestOutsideField {}

@Component({
	selector: 'brn-test-picker',
	imports: [BrnCalendarImports, BrnTestOutsideField],
	providers: [
		provideBrnFormControl<Date | null>({
			idPrefix: 'brn-test-picker-',
			equalProposal: 'refused',
			empty: null,
			parse: (raw) => (raw instanceof Date ? raw : null),
			equal: (a, b) => a?.getTime() === b?.getTime(),
		}),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnFormControl],
	template: `
		@if (open()) {
			<div
				brnCalendarRoot
				brnTestOutsideField
				data-testid="calendar"
				[value]="shown()"
				[today]="today"
				(valueChange)="picked.emit($event)"
			>
				<table brnCalendarGrid #grid="brnCalendarGrid" aria-label="month">
					<tbody>
						@for (week of grid.weeks(); track $index) {
							<tr>
								@for (day of week; track day.getTime()) {
									<td [brnCalendarCell]="day">
										<button [brnCalendarDay]="day">{{ day.getDate() }}</button>
									</td>
								}
							</tr>
						}
					</tbody>
				</table>
			</div>
		}
		<button data-testid="inside">inside the picker</button>
	`,
})
class BrnTestPicker {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<Date | null>;
	public readonly open = input(true);
	public readonly shown = input<Date | null>(null);
	public readonly picked = output<unknown>();
	public readonly today = at(2025, 8, 15);
}

async function picker(field: boolean, form = new FormControl<Date | null>(null, Validators.required)) {
	const picked = vi.fn();
	const inner = '<brn-test-picker data-testid="picker" [formControl]="form" (picked)="picked($event)" />';
	const view = await render(
		field ? `<div brnField data-testid="field"><label brnFieldLabel>Date</label>${inner}</div>` : inner,
		{ imports: [BrnTestPicker, ReactiveFormsModule, ...BrnFieldImports], componentProperties: { form, picked } },
	);
	await view.fixture.whenStable();
	return { form, picked, view };
}

describe.each([false, true])('a calendar inside another form control (in a field: %s)', (field) => {
	it('tells its owner about a pick and leaves the form control of the owner alone', async () => {
		const { form, picked, view } = await picker(field);
		dayButton(20).click();
		await view.fixture.whenStable();
		expect(picked).toHaveBeenCalledExactlyOnceWith(at(2025, 8, 20));
		expect(form.value).toBeNull();
		expect(form.dirty).toBe(false);
	});

	it('does not touch the form control of the owner when focus leaves the days for the rest of the owner', async () => {
		const { form, view } = await picker(field);
		dayButton(15).focus();
		screen.getByTestId('inside').focus();
		await view.fixture.whenStable();
		expect(form.touched).toBe(false);
		screen.getByTestId('inside').blur();
		await view.fixture.whenStable();
		expect(form.touched).toBe(true);
	});

	it('is disabled while the form control of the owner is disabled', async () => {
		const { form, view } = await picker(field);
		form.disable();
		await view.fixture.whenStable();
		expect(screen.getByTestId('calendar')).toHaveAttribute('data-disabled');
		form.enable();
		await view.fixture.whenStable();
		expect(screen.getByTestId('calendar')).not.toHaveAttribute('data-disabled');
	});

	it('shows its own value input and not the value of the form control', async () => {
		const { form, view } = await picker(field);
		form.setValue(at(2025, 8, 20));
		await view.fixture.whenStable();
		expect(one('[data-testid="calendar"]').querySelector('[data-selected]')).toBeNull();
		expect(screen.getByTestId('picker')).toBeInTheDocument();
	});
});

describe('a field around a form control that holds a calendar cut off from the field', () => {
	const fieldElement = (): HTMLElement => screen.getByTestId('field');

	it('is filled by the value of the owner and not by the calendar', async () => {
		const { form, view } = await picker(true);
		expect(fieldElement()).not.toHaveAttribute('data-filled');
		form.setValue(at(2025, 8, 20));
		await view.fixture.whenStable();
		expect(fieldElement()).toHaveAttribute('data-filled');
	});

	it('is not dirty after a pick that the owner did not take', async () => {
		const { view } = await picker(true);
		dayButton(20).click();
		await view.fixture.whenStable();
		expect(fieldElement()).not.toHaveAttribute('data-dirty');
		expect(fieldElement()).not.toHaveAttribute('data-filled');
	});

	it('labels the owner and not the calendar', async () => {
		await picker(true);
		const label = one<HTMLElement>('[brnFieldLabel]');
		expect(screen.getByTestId('calendar')).not.toHaveAttribute('aria-labelledby');
		expect(label.getAttribute('for')).toMatch(/^brn-test-picker-/);
		expect(label.getAttribute('for')).not.toBe(screen.getByTestId('calendar').id);
	});

	it('keeps the state of the owner while a calendar with another value comes and goes', async () => {
		const form = new FormControl<Date | null>(null, Validators.required);
		const view = await render(
			`<div brnField data-testid="field">
				<label brnFieldLabel>Date</label>
				<brn-test-picker data-testid="picker" [formControl]="form" [open]="open" [shown]="shown" />
			</div>`,
			{
				imports: [BrnTestPicker, ReactiveFormsModule, ...BrnFieldImports],
				componentProperties: { form, open: false, shown: at(2025, 8, 5) },
			},
		);
		const show = async (open: boolean): Promise<void> => {
			await view.rerender({ componentProperties: { open }, partialUpdate: true });
			await view.fixture.whenStable();
		};
		const label = one<HTMLElement>('[brnFieldLabel]');
		const target = label.getAttribute('for');
		expect(target).toMatch(/^brn-test-picker-/);
		await show(true);
		expect(screen.getByTestId('calendar')).toBeInTheDocument();
		expect(fieldElement()).not.toHaveAttribute('data-filled');
		expect(label.getAttribute('for')).toBe(target);
		form.setValue(at(2025, 8, 20));
		await show(false);
		expect(screen.queryByTestId('calendar')).toBeNull();
		expect(fieldElement()).toHaveAttribute('data-filled');
		expect(form.value).toEqual(at(2025, 8, 20));
		expect(label.getAttribute('for')).toBe(target);
		form.disable();
		await view.fixture.whenStable();
		expect(fieldElement()).toHaveAttribute('data-disabled');
	});
});
