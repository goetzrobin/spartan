import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDatePickerImports, HlmDatePickerMulti } from '@spartan-ng/helm/date-picker';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmDatePickerMulti<Date>>({
	title: 'Date Picker Multi',
	component: HlmDatePickerMulti,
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
			<hlm-date-picker-multi [minDate]="minDate" [maxDate]="maxDate" [captionLayout]="captionLayout">
                <hlm-date-picker-trigger buttonId="date">Pick a date</hlm-date-picker-trigger>
            </hlm-date-picker-multi>
		</div>
		`,
	}),
});

export const Default: Story<HlmDatePickerMulti<Date>> = {
	args: { minDate: new Date(2020, 4, 1), maxDate: new Date(2030, 6, 1), captionLayout: 'label' },
};

export const Input: Story<HlmDatePickerMulti<Date>> = {
	render: () => ({
		props: {},
		template: `
		<div class="preview flex min-h-[350px] w-full justify-center p-10 items-center">
			<hlm-date-picker-multi>
				<hlm-date-multi-input inputId="date-input" placeholder="dd/MM/yyyy, dd/MM/yyyy" />
				<hlm-date-picker-trigger buttonId="date-trigger" [showTrigger]="false">unset</hlm-date-picker-trigger>
			</hlm-date-picker-multi>
		</div>
		`,
	}),
};

export const WithHintAndError: Story<HlmDatePickerMulti<Date>> = {
	render: (args) => ({
		props: {
			...args,
			form: new FormGroup({
				dates: new FormControl(null, { validators: [Validators.required] }),
			}),
		},
		template: `
		<form [formGroup]="form" class="space-y-3 w-full max-w-sm">
			<div hlmField>
				<label hlmFieldLabel>Dates *</label>
				<hlm-date-picker-multi
					formControlName="dates"
					[captionLayout]="captionLayout"
					[minDate]="minDate"
					[maxDate]="maxDate">
					<hlm-date-picker-trigger buttonId="date">Select dates</hlm-date-picker-trigger>
				</hlm-date-picker-multi>

				<p hlmFieldDescription>Select multiple dates for your availability.</p>

				<hlm-field-error>Select at least one date to continue.</hlm-field-error>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<button hlmBtn type="button" (click)="form.markAllAsTouched()">Validate</button>
				<button hlmBtn variant="outline" type="button" (click)="form.reset()">Reset</button>
			</div>
		</form>
		`,
	}),
};
