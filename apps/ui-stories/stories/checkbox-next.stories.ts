import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import type { BrnCheckboxRoot } from '@spartan-ng/brain/checkbox-next';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmCheckbox, HlmCheckboxImports } from '@spartan-ng/helm/checkbox-next';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { HlmLabel } from '@spartan-ng/helm/label-next';
import { defineStories, type Story } from '../src/story';

@Component({
	selector: 'checkbox-next-forms-story',
	imports: [HlmCheckboxImports, HlmButton, HlmLabel, ReactiveFormsModule, JsonPipe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div class="flex items-center gap-4">
				<label for="testCheckboxForms" hlmLabel>Test Checkbox with Reactive Forms</label>
				<hlm-checkbox id="testCheckboxForms" formControlName="checkbox" />
				<button hlmBtn type="button" (click)="toggleDisabled()">Enable or disable checkbox</button>
			</div>
		</form>
		<p data-testid="value">{{ form.getRawValue() | json }}</p>
	`,
})
class CheckboxNextFormsStory {
	public readonly form = inject(FormBuilder).group({ checkbox: [false] });

	protected toggleDisabled(): void {
		if (this.form.enabled) this.form.disable();
		else this.form.enable();
	}
}

@Component({
	selector: 'checkbox-next-hint-error-story',
	imports: [HlmCheckboxImports, HlmButton, HlmFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form" class="space-y-3">
			<div hlmField validationMode="onBlur" orientation="horizontal" class="items-start gap-2">
				<hlm-checkbox id="field-terms" formControlName="agreement" />
				<label hlmFieldLabel for="field-terms" class="font-normal">I agree to the terms and conditions.</label>
				<hlm-field-error>You must accept the terms to continue.</hlm-field-error>
			</div>

			<div class="flex flex-wrap gap-2">
				<button hlmBtn type="button" (click)="form.markAllAsTouched()">Validate</button>
				<button hlmBtn variant="outline" type="button" (click)="form.reset()">Reset</button>
			</div>
		</form>
	`,
})
class CheckboxNextHintErrorStory {
	public readonly form = inject(FormBuilder).group({ agreement: [false, Validators.requiredTrue] });
}

@Component({
	selector: 'checkbox-next-native-form-story',
	imports: [HlmCheckboxImports, HlmLabel, HlmButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form class="flex flex-col items-start gap-4" (submit)="submit($event)">
			<div class="flex items-center gap-2">
				<hlm-checkbox id="marketing" name="marketing" value="yes" uncheckedValue="no" />
				<label for="marketing" hlmLabel>Marketing emails</label>
			</div>
			<div class="flex items-center gap-2">
				<hlm-checkbox id="terms" name="terms" required />
				<label for="terms" hlmLabel>Accept terms</label>
			</div>
			<div class="flex gap-2">
				<button hlmBtn type="submit">Submit</button>
				<button hlmBtn variant="outline" type="reset">Reset</button>
			</div>
		</form>
		<p data-testid="submitted">{{ submitted() }}</p>
	`,
})
class CheckboxNextNativeFormStory {
	protected readonly submitted = signal('nothing submitted');

	protected submit(event: SubmitEvent): void {
		event.preventDefault();
		const data = new FormData(event.target as HTMLFormElement);
		this.submitted.set(`marketing=${String(data.get('marketing'))} terms=${String(data.get('terms'))}`);
	}
}

@Component({
	selector: 'checkbox-next-group-story',
	imports: [HlmCheckboxImports, HlmLabel, HlmButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form class="flex flex-col items-start gap-4" (submit)="submit($event)">
			<span id="fruits-caption" class="text-sm font-medium">Fruits</span>
			<div hlmCheckboxGroup aria-labelledby="fruits-caption" [allValues]="all" [(value)]="value">
				<div class="flex items-center gap-2">
					<hlm-checkbox parent id="all-fruits" />
					<label for="all-fruits" hlmLabel>All fruits</label>
				</div>
				@for (fruit of all; track fruit) {
					<div class="ml-6 flex items-center gap-2">
						<hlm-checkbox [id]="'fruit-' + fruit" name="fruit" [value]="fruit" [disabled]="fruit === 'cherry'" />
						<label [for]="'fruit-' + fruit" hlmLabel class="capitalize">{{ fruit }}</label>
					</div>
				}
			</div>
			<button hlmBtn type="submit">Submit</button>
		</form>
		<p data-testid="value">{{ value().join(',') || 'none' }}</p>
		<p data-testid="submitted">{{ submitted() }}</p>
	`,
})
class CheckboxNextGroupStory {
	protected readonly all = ['apple', 'banana', 'cherry'];
	protected readonly value = signal<readonly string[]>(['banana']);
	protected readonly submitted = signal('nothing submitted');

	protected submit(event: SubmitEvent): void {
		event.preventDefault();
		const data = new FormData(event.target as HTMLFormElement);
		this.submitted.set(`fruit=${data.getAll('fruit').join(',')}`);
	}
}

@Component({
	selector: 'checkbox-next-controlled-story',
	imports: [HlmCheckboxImports, HlmLabel],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="flex flex-col gap-3">
			<div class="flex items-center gap-2">
				<hlm-checkbox id="keep" [checked]="kept()" (checkedChangeDetails)="ask($event)" />
				<label for="keep" hlmLabel>Keep me signed in</label>
			</div>
			<div class="flex items-center gap-2">
				<hlm-checkbox id="allow" [(checked)]="allow" />
				<label for="allow" hlmLabel>Allow signing out</label>
			</div>
			<p data-testid="asked">asked {{ asked() }} times</p>
		</div>
	`,
})
class CheckboxNextControlledStory {
	protected readonly kept = signal(true);
	protected readonly allow = signal(false);
	protected readonly asked = signal(0);

	protected ask(details: BrnFormControlChangeDetails<boolean>): void {
		this.asked.update((count) => count + 1);
		if (!details.value && !this.allow()) {
			details.cancel();
			return;
		}
		this.kept.set(details.value);
	}
}

export default defineStories<BrnCheckboxRoot>({
	title: 'Checkbox Next',
	component: HlmCheckbox,
	imports: [
		HlmCheckboxImports,
		HlmLabel,
		CheckboxNextFormsStory,
		CheckboxNextHintErrorStory,
		CheckboxNextNativeFormStory,
		CheckboxNextGroupStory,
		CheckboxNextControlledStory,
	],
});

export const Default: Story<BrnCheckboxRoot> = {
	notes: {
		try: 'Click the checkbox, then Tab to it and press Space and Enter.',
		expect: 'A click and Space toggle it and show the tick. Enter does nothing here: a checkbox is not a button.',
	},
	render: () => ({
		template: `
      <hlm-checkbox id='testCheckbox' aria-label='test checkbox' />
    `,
	}),
};

export const InsideLabel: Story<BrnCheckboxRoot> = {
	notes: {
		try: 'Click the label text.',
		expect: 'The checkbox toggles and takes its name from the label.',
	},
	render: () => ({
		template: `
      <label class='flex items-center' hlmLabel> Test Checkbox
        <hlm-checkbox class='ml-2' id='testCheckbox' />
      </label>
    `,
	}),
};

export const LabeledWithAriaLabeledBy: Story<BrnCheckboxRoot> = {
	notes: {
		try: 'Click the label, then the checkbox.',
		expect: 'Both toggle it. Its name comes from aria-labelledby.',
	},
	render: () => ({
		template: `
      <div class='flex items-center'>
        <label id='testCheckboxLabel' for='testCheckboxAria' hlmLabel>Test Checkbox</label>
        <hlm-checkbox class='ml-2' id='testCheckboxAria' aria-labelledby='testCheckboxLabel' />
      </div>
    `,
	}),
};

export const Disabled: Story<BrnCheckboxRoot> = {
	notes: {
		try: 'Click the first two checkboxes and their labels, then the third.',
		expect: 'The disabled ones stay as they are and are skipped by Tab; the third toggles.',
	},
	render: () => ({
		template: `
      <div class='flex items-center gap-2'>
        <hlm-checkbox disabled id='testCheckboxDis1' />
        <label for='testCheckboxDis1' hlmLabel>Disabled Checkbox</label>
      </div>
      <div class='flex items-center gap-2 pt-4'>
        <hlm-checkbox disabled defaultChecked id='testCheckboxDis2' />
        <label for='testCheckboxDis2' hlmLabel>Disabled Checked Checkbox</label>
      </div>
      <div class='flex items-center gap-2 pt-4'>
        <hlm-checkbox id='testCheckboxDis3' />
        <label for='testCheckboxDis3' hlmLabel>Enabled Checkbox</label>
      </div>
    `,
	}),
};

export const DisabledWithForms: Story<BrnCheckboxRoot> = {
	notes: {
		try: 'Toggle the checkbox, press the button, try to toggle again, press the button once more.',
		expect: 'While the form is disabled the checkbox does not change; the value below follows every change.',
	},
	render: () => ({
		template: '<checkbox-next-forms-story />',
	}),
};

export const Indeterminate: Story<BrnCheckboxRoot> = {
	notes: {
		try: 'Click the checkbox twice.',
		expect:
			'It keeps showing the mixed mark: indeterminate is an input the application sets, not a value a click changes.',
	},
	render: () => ({
		template: `
      <div class='flex items-center'>
        <label id='testCheckboxLabel' for='testCheckboxIndeterminate' hlmLabel>Test Checkbox</label>
        <hlm-checkbox indeterminate class='ml-2' id='testCheckboxIndeterminate' aria-labelledby='testCheckboxLabel' />
      </div>
    `,
	}),
};

export const ReadOnly: Story<BrnCheckboxRoot> = {
	notes: {
		try: 'Tab to the checkbox, press Space, then click it.',
		expect: 'It takes focus and stays checked: a read-only checkbox cannot be changed by the user.',
	},
	render: () => ({
		template: `
      <div class='flex items-center gap-2'>
        <hlm-checkbox readonly defaultChecked id='testCheckboxReadOnly' />
        <label for='testCheckboxReadOnly' hlmLabel>Read-only Checkbox</label>
      </div>
    `,
	}),
};

export const WithHintAndError: Story<BrnCheckboxRoot> = {
	notes: {
		try: 'Press Validate, tick the checkbox, then press Reset.',
		expect: 'Validate shows the error and the invalid ring; ticking clears them; Reset unticks it.',
	},
	render: () => ({
		template: '<checkbox-next-hint-error-story />',
	}),
};

export const NativeForm: Story<BrnCheckboxRoot> = {
	notes: {
		try: 'Press Submit, tick both checkboxes, press Submit again. Then focus a checkbox and press Enter.',
		expect:
			'The first submit is blocked by the required checkbox. With both ticked it submits marketing=yes terms=on. Enter on a checkbox submits the form without changing the checkbox.',
	},
	render: () => ({
		template: '<checkbox-next-native-form-story />',
	}),
};

export const Group: Story<BrnCheckboxRoot> = {
	notes: {
		try: 'Click "All fruits" three times, then tick Apple and press Submit.',
		expect:
			'The parent shows the mixed mark while only some are ticked. Its clicks go: every enabled fruit, none, back to what you had. The disabled Cherry never changes. Submit sends the ticked fruits and never the parent.',
	},
	render: () => ({
		template: '<checkbox-next-group-story />',
	}),
};

export const Controlled: Story<BrnCheckboxRoot> = {
	notes: {
		try: 'Click "Keep me signed in", tick "Allow signing out", then click the first one again.',
		expect: 'The first click is canceled and the tick stays; once allowed, it unticks.',
	},
	render: () => ({
		template: '<checkbox-next-controlled-story />',
	}),
};
