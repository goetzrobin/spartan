import { BrnJalaliDateAdapter, provideDateAdapter } from '@spartan-ng/brain/date-time';
import { BrnFieldImports, BrnForm } from '@spartan-ng/brain/field-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { at, datePickerImports, dayOf, editFormat, field, parse } from './brn-date-picker-host.test';

const trigger = `<button brnDatePickerTrigger data-testid="trigger">open</button>`;
const withField = `
	<div brnDatePickerInputGroup>
		<input brnDatePickerInput aria-label="Date" /><button brnDatePickerClear>clear</button>${trigger}
	</div>`;

async function form(inside: string, attributes = 'required name="day"', properties: object = {}) {
	const submitted = vi.fn();
	const onSubmit = (event: SubmitEvent): void => {
		event.preventDefault();
		const target = event.target;
		if (target instanceof HTMLFormElement) submitted(new FormData(target).getAll('day'));
	};
	const view = await render(
		`<form (submit)="onSubmit($event)">
			<div brnDatePicker ${attributes} [editFormat]="editFormat" [parse]="parse">
				${inside}<brn-date-picker-inputs /><brn-test-date-popup />
			</div>
			<button>Save</button>
		</form>`,
		{ imports: datePickerImports, componentProperties: { onSubmit, editFormat, parse, ...properties } },
	);
	await view.fixture.whenStable();
	return submitted;
}

const save = (): Promise<void> => userEvent.click(screen.getByRole('button', { name: 'Save' }));

describe('a required date picker in a native form', () => {
	it('blocks the submit without a date and focuses its trigger, then submits the picked day', async () => {
		const submitted = await form(trigger);
		await save();
		expect(submitted).not.toHaveBeenCalled();
		await vi.waitFor(() => expect(screen.getByTestId('trigger')).toHaveFocus());
		await userEvent.click(screen.getByTestId('trigger'));
		await screen.findByTestId('popup');
		await userEvent.click(dayOf(at(2024, 6, 15)));
		await userEvent.keyboard('{Escape}');
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
		await save();
		expect(submitted).toHaveBeenCalledExactlyOnceWith(['2024-06-15']);
	});

	it('blocks the submit over a text that is not a date and focuses the text field', async () => {
		const submitted = await form(withField);
		await userEvent.click(field());
		await userEvent.keyboard('nope');
		await save();
		expect(submitted).not.toHaveBeenCalled();
		await vi.waitFor(() => expect(field()).toHaveFocus());
		expect(field()).toHaveValue('nope');
	});

	it('keeps the date when its day is pressed again', async () => {
		await form(trigger, 'required name="day" [defaultValue]="date"', { date: at(2024, 6, 15) });
		await userEvent.click(screen.getByTestId('trigger'));
		await screen.findByTestId('popup');
		await userEvent.click(dayOf(at(2024, 6, 15)));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(dayOf(at(2024, 6, 15))).toHaveAttribute('data-selected');
	});
});

describe('a date picker with a calendar of its own years', () => {
	it('submits the Gregorian day of a Jalali date', async () => {
		const day = { year: 1404, month: 9, day: 1, hour: 0, minute: 0, second: 0, millisecond: 0 };
		await render(
			`<form><div brnDatePicker name="day" [defaultValue]="date">${trigger}<brn-date-picker-inputs /></div></form>`,
			{
				imports: datePickerImports,
				providers: [provideDateAdapter(BrnJalaliDateAdapter)],
				componentProperties: { date: new BrnJalaliDateAdapter().create(day) },
			},
		);
		const element = document.querySelector('form');
		expect(element === null ? [] : new FormData(element).getAll('day')).toEqual(['2025-12-22']);
	});
});

describe('a disabled text field beside a trigger', () => {
	it('leaves the focus of a blocked submit to the trigger', async () => {
		await form(withField.replace('brnDatePickerInput ', 'brnDatePickerInput disabled '));
		await save();
		await vi.waitFor(() => expect(screen.getByTestId('trigger')).toHaveFocus());
	});
});

describe('a date picker in a blocked spartan form', () => {
	const blocked = async (inside: string): Promise<void> => {
		await render(
			`<form brnForm>
				<div brnField><label brnFieldLabel>Day</label>
					<div brnDatePicker required name="day">${inside}<brn-date-picker-inputs /></div>
					<p brnFieldError>Choose a date.</p>
				</div>
				<button>Save</button>
			</form>`,
			{ imports: [...datePickerImports, ...BrnFieldImports, BrnForm] },
		);
		await save();
	};

	it('gives focus to the text field and not to the clear button', async () => {
		await blocked(withField);
		await vi.waitFor(() => expect(field()).toHaveFocus());
	});

	it('gives focus, the label and the error to the trigger when the text field is disabled', async () => {
		await blocked(withField.replace('brnDatePickerInput ', 'brnDatePickerInput disabled '));
		const button = screen.getByTestId('trigger');
		await vi.waitFor(() => expect(button).toHaveFocus());
		expect(button).toHaveAttribute('aria-invalid', 'true');
		expect(button).toHaveAccessibleDescription('Choose a date.');
		expect(screen.getByText<HTMLLabelElement>('Day').control).toBe(button);
		expect(button.id).not.toBe(field().id);
	});

	it('gives focus and the label to the first of two triggers', async () => {
		await blocked(`${trigger}<button brnDatePickerTrigger data-testid="other">other</button>`);
		await vi.waitFor(() => expect(screen.getByTestId('trigger')).toHaveFocus());
		expect(screen.getByText<HTMLLabelElement>('Day').control).toBe(screen.getByTestId('trigger'));
	});

	it('gives the label to a trigger that comes before a text field disabled by a binding', async () => {
		await blocked(`${trigger}<input brnDatePickerInput aria-label="Date" [disabled]="true" />`);
		expect(screen.getByText<HTMLLabelElement>('Day').control).toBe(screen.getByTestId('trigger'));
	});

	it('gives focus to the trigger when a fieldset disables the text field', async () => {
		await blocked(`<fieldset disabled><input brnDatePickerInput aria-label="Date" /></fieldset>${trigger}`);
		await vi.waitFor(() => expect(screen.getByTestId('trigger')).toHaveFocus());
	});

	it('gives focus to the trigger when there is no text field', async () => {
		await blocked(trigger);
		await vi.waitFor(() => expect(screen.getByTestId('trigger')).toHaveFocus());
	});
});

describe('the clear button beside a trigger', () => {
	it('gives focus to the trigger, because it hides itself', async () => {
		await form(`<button brnDatePickerClear>clear</button>${trigger}`, '[defaultValue]="date"', {
			date: at(2024, 6, 15),
		});
		await userEvent.click(screen.getByRole('button', { name: 'clear' }));
		await vi.waitFor(() => expect(screen.getByTestId('trigger')).toHaveFocus());
	});
});
