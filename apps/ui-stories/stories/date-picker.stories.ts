import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDatePicker, HlmDatePickerImports } from '@spartan-ng/helm/date-picker';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmDatePicker<Date>>({
	title: 'Date Picker',
	component: HlmDatePicker,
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
			<hlm-date-picker [minDate]="minDate" [maxDate]="maxDate" [captionLayout]="captionLayout">
                <hlm-date-picker-trigger buttonId="date">Pick a date</hlm-date-picker-trigger>
            </hlm-date-picker>
		</div>
		`,
	}),
});

const pad = (value: number): string => String(value).padStart(2, '0');

/** Display format (shown on blur / in the trigger) - intentionally distinct from the edit format. */
const formatDate = (date: Date): string => date.toDateString();

/** Edit format (shown while focused) - `dd/MM/yyyy`. */
const formatInputDate = (date: Date): string =>
	`${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;

/** Parses `dd/MM/yyyy` back into a `Date`. Does not understand the display format on purpose. */
const parseDate = (value: string): Date | null => {
	const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
	if (!match) return null;
	const date = new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
	return isNaN(date.getTime()) ? null : date;
};

export const Default: Story<HlmDatePicker<Date>> = {
	args: { minDate: new Date(2020, 4, 1), maxDate: new Date(2030, 6, 1), captionLayout: 'label' },
};

export const Input: Story<HlmDatePicker<Date>> = {
	render: () => ({
		props: { formatDate, formatInputDate, parseDate },
		template: `
		<div class="preview flex min-h-[350px] w-full justify-center p-10 items-center">
			<hlm-date-picker [formatDate]="formatDate">
				<hlm-date-picker-input
					inputId="date-input"
					placeholder="dd/MM/yyyy"
					[parseDate]="parseDate"
					[formatInputDate]="formatInputDate"
				/>
				<hlm-date-picker-trigger buttonId="date-trigger" [showTrigger]="false">unset</hlm-date-picker-trigger>
			</hlm-date-picker>
		</div>
		`,
	}),
};

/**
 * Preseeds the picker with a month-end date (the 31st of August) and dropdown captions.
 * Navigating to a shorter month (e.g. November) from this date used to roll the focused
 * month forward to December because the 31st does not exist in the target month.
 * See https://github.com/spartan-ng/spartan/issues/1720
 */
export const PreselectedEndOfMonth: Story<HlmDatePicker<Date>> = {
	args: { captionLayout: 'dropdown' },
	render: (args) => ({
		props: { ...args, date: new Date(2024, 7, 31) },
		template: `
		<div class="preview flex min-h-[350px] w-full justify-center p-10 items-center">
			<hlm-date-picker [minDate]="minDate" [maxDate]="maxDate" [captionLayout]="captionLayout" [date]="date">
                <hlm-date-picker-trigger buttonId="date">Pick a date</hlm-date-picker-trigger>
            </hlm-date-picker>
		</div>
		`,
	}),
};

/**
 * Preseeds the picker with the 19th of October and a min date on the 22nd of August.
 * Picking August in the month dropdown aimed at the 19th of August, which is before min:
 * setFocusedDate rejected it, the dropdown showed August and the grid stayed on October.
 */
export const PreselectedWithMinDate: Story<HlmDatePicker<Date>> = {
	args: { captionLayout: 'dropdown' },
	render: (args) => ({
		props: { ...args, date: new Date(2024, 9, 19), minDate: new Date(2024, 7, 22) },
		template: `
		<div class="preview flex min-h-[350px] w-full justify-center p-10 items-center">
			<hlm-date-picker [minDate]="minDate" [captionLayout]="captionLayout" [date]="date">
                <hlm-date-picker-trigger buttonId="date">Pick a date</hlm-date-picker-trigger>
            </hlm-date-picker>
		</div>
		`,
	}),
};

export const WithHintAndError: Story<HlmDatePicker<Date>> = {
	render: (args) => ({
		props: {
			...args,
			form: new FormGroup({
				date: new FormControl(null, { validators: [Validators.required] }),
			}),
		},
		template: `
		<form [formGroup]="form" class="space-y-3 w-full max-w-sm">

			<div hlmField>
				<label hlmFieldLabel>Date *</label>
				<hlm-date-picker
					formControlName="date"
					[captionLayout]="captionLayout"
					[minDate]="minDate"
					[maxDate]="maxDate">
					<hlm-date-picker-trigger buttonId="date">Select a date</hlm-date-picker-trigger>
				</hlm-date-picker>

				<p hlmFieldDescription>Pick a date for the event so we can reserve the room.</p>

				<hlm-field-error>Select a date to continue.</hlm-field-error>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<button hlmBtn type="button" (click)="form.markAllAsTouched()">Validate</button>
				<button hlmBtn variant="outline" type="button" (click)="form.reset()">Reset</button>
			</div>
		</form>
		`,
	}),
};
