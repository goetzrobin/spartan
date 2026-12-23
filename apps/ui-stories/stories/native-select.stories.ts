import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmNativeSelect, HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmNativeSelect>({
	title: 'Native Select',
	component: HlmNativeSelect,
	imports: [HlmNativeSelectImports, HlmFieldImports, ReactiveFormsModule, HlmButton],
});

export const Default: Story<HlmNativeSelect> = {
	render: () => ({
		template: `
<label class="sr-only" for="fruit">Fruit</label>
<hlm-native-select selectId="fruit">
  <option hlmNativeSelectOption value="">Select a fruit</option>
  <option hlmNativeSelectOption value="apple">Apple</option>
  <option hlmNativeSelectOption value="banana">Banana</option>
  <option hlmNativeSelectOption value="blueberry">Blueberry</option>
  <option hlmNativeSelectOption value="pineapple">Pineapple</option>
</hlm-native-select>
		`,
	}),
};

export const WithHintAndError: Story<HlmNativeSelect> = {
	render: (args) => ({
		props: {
			...args,
			form: new FormGroup({
				fruit: new FormControl('', { validators: [Validators.required] }),
			}),
		},
		template: /* HTML */ `
			<form [formGroup]="form" class="w-full max-w-sm space-y-3">
				<div hlmField>
					<label hlmFieldLabel>Fruit *</label>
					<hlm-native-select id="select-fruit" formControlName="fruit">
						<option hlmNativeSelectOption value="">Select a fruit</option>
						<option hlmNativeSelectOption value="apple">Apple</option>
						<option hlmNativeSelectOption value="banana">Banana</option>
						<option hlmNativeSelectOption value="blueberry">Blueberry</option>
						<option hlmNativeSelectOption value="pineapple">Pineapple</option>
					</hlm-native-select>

					<p hlmFieldDescription>Pick a fruit so we can tailor the recommendations.</p>

					<hlm-field-error>Select your favorite fruit to continue.</hlm-field-error>
				</div>

				<div class="flex flex-wrap items-center gap-2">
					<button hlmBtn type="button" (click)="form.markAllAsTouched()">Validate</button>
					<button hlmBtn variant="outline" type="button" (click)="form.reset()">Reset</button>
				</div>
			</form>
		`,
	}),
};
