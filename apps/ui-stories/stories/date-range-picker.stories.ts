import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDatePickerImports, HlmDateRangePicker } from '@spartan-ng/helm/date-picker';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmDateRangePicker<Date>>({
	title: 'Date Range Picker',
	component: HlmDateRangePicker,
	args: {
		captionLayout: 'label',
		minDate: new Date(2020, 4, 1),
		maxDate: new Date(2030, 6, 1),
	},
	imports: [HlmDatePickerImports, ReactiveFormsModule, HlmFieldImports, HlmButton],
	render: ({ ...args }) => ({
		props: args,
		template: `
		<div class="preview flex min-h-[350px] w-full justify-center p-10 items-center">
			<hlm-date-range-picker [minDate]="minDate" [maxDate]="maxDate" [captionLayout]="captionLayout">
                <hlm-date-picker-trigger buttonId="date">Pick a date</hlm-date-picker-trigger>
            </hlm-date-range-picker>
		</div>
		`,
	}),
});

const pad = (value: number): string => String(value).padStart(2, '0');
const toInput = (date: Date): string => `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;

/** Display format (shown on blur / in the trigger) - intentionally distinct from the edit format. */
const formatDates = (dates: [Date | null, Date | null]): string =>
	dates
		.filter((date): date is Date => !!date)
		.map((date) => date.toDateString())
		.join(' to ');

/** Edit format (shown while focused) - `dd/MM/yyyy - dd/MM/yyyy`. */
const formatInputDates = (dates: [Date | null, Date | null]): string =>
	dates
		.filter((date): date is Date => !!date)
		.map(toInput)
		.join(' - ');

/** Parses `dd/MM/yyyy - dd/MM/yyyy`. Does not understand the display format on purpose. */
const parseDate = (value: string): [Date, Date] | null => {
	const parts = value.split(' - ').map((part) => part.trim());
	if (parts.length !== 2) return null;

	const dates = parts.map((part) => {
		const match = part.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
		if (!match) return undefined;
		const date = new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
		return isNaN(date.getTime()) ? undefined : date;
	});

	if (!dates[0] || !dates[1]) return null;
	return [dates[0], dates[1]];
};

export const Default: Story<HlmDateRangePicker<Date>> = {
	args: { minDate: new Date(2020, 4, 1), maxDate: new Date(2030, 6, 1), captionLayout: 'label' },
};

export const Input: Story<HlmDateRangePicker<Date>> = {
	render: () => ({
		props: { formatDates, formatInputDates, parseDate },
		template: `
		<div class="preview flex min-h-[350px] w-full justify-center p-10 items-center">
			<hlm-date-range-picker [formatDates]="formatDates">
				<hlm-date-range-input
					inputId="date-input"
					placeholder="dd/MM/yyyy - dd/MM/yyyy"
					[parseDate]="parseDate"
					[formatInputDates]="formatInputDates"
				/>
				<hlm-date-picker-trigger buttonId="date-trigger" [showTrigger]="false">unset</hlm-date-picker-trigger>
			</hlm-date-range-picker>
		</div>
		`,
	}),
};

export const WithHintAndError: Story<HlmDateRangePicker<Date>> = {
	render: (args) => ({
		props: {
			...args,
			form: new FormGroup({
				dateRange: new FormControl(null, { validators: [Validators.required] }),
			}),
		},
		template: `
		<form [formGroup]="form" class="space-y-3 w-full max-w-sm">
			<div hlmField>
				<label hlmFieldLabel>Date Range *</label>
				<hlm-date-range-picker
					formControlName="dateRange"
					[captionLayout]="captionLayout"
					[minDate]="minDate"
					[maxDate]="maxDate">
					<hlm-date-picker-trigger buttonId="date">Select a date range</hlm-date-picker-trigger>
				</hlm-date-range-picker>

				<p hlmFieldDescription>Pick a start and end date for your booking.</p>

				<hlm-field-error>Select a date range to continue.</hlm-field-error>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<button hlmBtn type="button" (click)="form.markAllAsTouched()">Validate</button>
				<button hlmBtn variant="outline" type="button" (click)="form.reset()">Reset</button>
			</div>
		</form>
		`,
	}),
};
