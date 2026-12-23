import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import type { BrnRadioGroup } from '@spartan-ng/brain/radio-group-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { HlmLabel } from '@spartan-ng/helm/label-next';
import { HlmRadioGroup, HlmRadioGroupImports } from '@spartan-ng/helm/radio-group-next';
import { HlmCode, HlmSmall } from '@spartan-ng/helm/typography';
import { defineStories, type Story } from '../src/story';

@Component({
	selector: 'radio-group-next-example',
	imports: [HlmRadioGroupImports, FormsModule, HlmButton, HlmCode, HlmSmall, HlmLabel],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<small hlmSmall id="version-label" class="font-semibold">Choose a version</small>
		<hlm-radio-group
			class="font-mono text-sm font-medium"
			aria-labelledby="version-label"
			[ngModel]="version()"
			(ngModelChange)="version.set($event)"
		>
			@for (option of versions; track option) {
				<label class="flex items-center gap-3" hlmLabel>
					<hlm-radio [value]="option" />
					v{{ option }}
				</label>
			}
			<label class="flex items-center gap-3" hlmLabel data-testid="disabledLabel">
				<hlm-radio disabled value="15.2.0" />
				v15.2.0
			</label>
		</hlm-radio-group>
		<div class="my-2 flex space-x-2">
			<button size="sm" hlmBtn variant="outline" (click)="version.set('16.0.0')">Set to v16.0.0</button>
			<button size="sm" hlmBtn variant="outline" (click)="version.set(null)">Reset</button>
		</div>
		<small hlmSmall class="mt-6 block font-semibold">
			Current Version:
			<code data-testid="currentVersion" hlmCode class="text-xs">{{ version() ?? 'none' }}</code>
		</small>
	`,
})
class RadioGroupNextExample {
	protected readonly versions = ['16.1.4', '16.0.0', '15.8.0'];
	protected readonly version = signal<string | null>('16.1.4');
}

@Component({
	selector: 'radio-group-next-hint-error-story',
	imports: [HlmRadioGroupImports, ReactiveFormsModule, HlmFieldImports, HlmButton, HlmLabel],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form" class="max-w-lg space-y-3">
			<div hlmField validationMode="onBlur">
				<label hlmFieldLabel>Billing Frequency *</label>
				<hlm-radio-group formControlName="plan" class="text-sm font-medium">
					@for (plan of plans; track plan.value) {
						<div class="flex items-center gap-3">
							<hlm-radio [value]="plan.value" [id]="plan.value" />
							<label hlmLabel class="font-normal" [for]="plan.value">{{ plan.label }}</label>
						</div>
					}
				</hlm-radio-group>
				<p hlmFieldDescription>Pick a plan to see the billing schedule.</p>
				<hlm-field-error>Choose a plan to continue.</hlm-field-error>
			</div>

			<div class="flex flex-wrap gap-2">
				<button hlmBtn type="button" (click)="form.markAllAsTouched()">Validate</button>
				<button hlmBtn variant="outline" type="button" (click)="form.reset()">Reset</button>
			</div>
		</form>
	`,
})
class RadioGroupNextHintErrorStory {
	protected readonly plans = [
		{ value: 'monthly', label: 'Monthly - $9.99' },
		{ value: 'annual', label: 'Annual - $99.99' },
		{ value: 'lifetime', label: 'Lifetime - $299.99' },
	];
	public readonly form = inject(FormBuilder).group({ plan: ['', Validators.required] });
}

@Component({
	selector: 'radio-group-next-native-form-story',
	imports: [HlmRadioGroupImports, HlmLabel, HlmButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form class="flex flex-col items-start gap-4" (submit)="submit($event)">
			<hlm-radio-group name="size" required aria-label="Size">
				@for (size of sizes; track size) {
					<label class="flex items-center gap-3" hlmLabel>
						<hlm-radio [value]="size" />
						{{ size }}
					</label>
				}
			</hlm-radio-group>
			<div class="flex gap-2">
				<button hlmBtn type="submit">Submit</button>
				<button hlmBtn variant="outline" type="reset">Reset</button>
			</div>
			<p data-testid="submitted">{{ submitted() }}</p>
		</form>
	`,
})
class RadioGroupNextNativeFormStory {
	protected readonly sizes = ['small', 'medium', 'large'];
	protected readonly submitted = signal('nothing submitted');

	protected submit(event: SubmitEvent): void {
		event.preventDefault();
		const size = new FormData(event.currentTarget as HTMLFormElement).get('size');
		this.submitted.set(`size=${typeof size === 'string' ? size : 'none'}`);
	}
}

@Component({
	selector: 'radio-group-next-controlled-story',
	imports: [HlmRadioGroupImports, HlmLabel],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-radio-group aria-label="Plan" [value]="plan()" (valueChangeDetails)="ask($event)">
			@for (option of plans; track option) {
				<label class="flex items-center gap-3" hlmLabel>
					<hlm-radio [value]="option" />
					{{ option }}
				</label>
			}
		</hlm-radio-group>
		<p data-testid="asked">asked {{ asked() }} times, enterprise refused</p>
	`,
})
class RadioGroupNextControlledStory {
	protected readonly plans = ['free', 'pro', 'enterprise'];
	protected readonly plan = signal('free');
	protected readonly asked = signal(0);

	protected ask(details: BrnFormControlChangeDetails<unknown>): void {
		this.asked.update((count) => count + 1);
		if (details.value === 'enterprise') {
			details.cancel();
			return;
		}
		this.plan.set(String(details.value));
	}
}

export default defineStories<BrnRadioGroup>({
	title: 'Radio Group Next',
	component: HlmRadioGroup,
	imports: [
		HlmRadioGroupImports,
		HlmLabel,
		RadioGroupNextExample,
		RadioGroupNextHintErrorStory,
		RadioGroupNextNativeFormStory,
		RadioGroupNextControlledStory,
	],
});

export const Default: Story<BrnRadioGroup> = {
	notes: {
		try: 'Click the radios and their labels, use the two buttons, then Tab into the group and press the arrow keys.',
		expect:
			'One radio is checked at a time and the text below follows. Arrow keys move the focus and the selection, skip the disabled radio and wrap around. Tab enters the group at the checked radio.',
	},
	render: () => ({ template: '<radio-group-next-example />' }),
};

export const LabelFor: Story<BrnRadioGroup> = {
	notes: {
		try: 'Click each label next to its radio, also the disabled one.',
		expect: 'The radio of the label is checked. The disabled radio stays unchecked and dimmed.',
	},
	render: () => ({
		template: `
		<hlm-radio-group class="text-sm font-medium" aria-label="Density">
			<div class="flex items-center gap-3">
				<hlm-radio value="default" id="default" />
				<label hlmLabel for="default">Default</label>
			</div>
			<div class="flex items-center gap-3">
				<hlm-radio value="comfortable" id="comfortable" />
				<label hlmLabel for="comfortable">Comfortable</label>
			</div>
			<div class="flex items-center gap-3">
				<hlm-radio value="compact" id="compact" />
				<label hlmLabel for="compact">Compact</label>
			</div>
			<div class="flex items-center gap-3">
				<hlm-radio disabled value="disabled" id="disabled" />
				<label hlmLabel for="disabled">Disabled</label>
			</div>
		</hlm-radio-group>
`,
	}),
};

export const Horizontal: Story<BrnRadioGroup> = {
	notes: {
		try: 'Tab into the group and press the left, right, up and down arrow keys.',
		expect: 'Left and right move the selection and wrap around; up and down do nothing.',
	},
	render: () => ({
		template: `
		<hlm-radio-group class="flex! gap-6 text-sm font-medium" orientation="horizontal" aria-label="Alignment" defaultValue="center">
			<label class="flex items-center gap-2" hlmLabel><hlm-radio value="left" />Left</label>
			<label class="flex items-center gap-2" hlmLabel><hlm-radio value="center" />Center</label>
			<label class="flex items-center gap-2" hlmLabel><hlm-radio value="right" />Right</label>
		</hlm-radio-group>
`,
	}),
};

export const Disabled: Story<BrnRadioGroup> = {
	notes: {
		try: 'Click the radios and their labels, then press Tab.',
		expect: 'Nothing changes, every radio is dimmed and Tab skips the group.',
	},
	render: () => ({
		template: `
		<hlm-radio-group class="text-sm font-medium" aria-label="Plan" defaultValue="pro" disabled>
			<label class="flex items-center gap-3" hlmLabel><hlm-radio value="free" />Free</label>
			<label class="flex items-center gap-3" hlmLabel><hlm-radio value="pro" />Pro</label>
		</hlm-radio-group>
`,
	}),
};

export const ReadOnly: Story<BrnRadioGroup> = {
	notes: {
		try: 'Tab into the group, press the arrow keys and click the other radio.',
		expect: 'The focus moves, the checked radio stays the same.',
	},
	render: () => ({
		template: `
		<hlm-radio-group class="text-sm font-medium" aria-label="Plan" defaultValue="pro" readonly>
			<label class="flex items-center gap-3" hlmLabel><hlm-radio value="free" />Free</label>
			<label class="flex items-center gap-3" hlmLabel><hlm-radio value="pro" />Pro</label>
		</hlm-radio-group>
`,
	}),
};

export const WithHintAndError: Story<BrnRadioGroup> = {
	notes: {
		try: 'Press Validate, pick a plan, then press Reset.',
		expect:
			'Validate shows the error and marks the group and its radios invalid; picking a plan clears it; Reset unchecks every radio.',
	},
	render: () => ({ template: '<radio-group-next-hint-error-story />' }),
};

export const NativeForm: Story<BrnRadioGroup> = {
	notes: {
		try: 'Press Submit with nothing chosen, choose a size, press Submit again.',
		expect:
			'The first submit is blocked by the browser and the focus goes to the first radio. The second shows the chosen size.',
	},
	render: () => ({ template: '<radio-group-next-native-form-story />' }),
};

export const Controlled: Story<BrnRadioGroup> = {
	notes: {
		try: 'Click pro, then enterprise, also with the arrow keys.',
		expect: 'pro is checked; enterprise is refused and the checked radio stays, while the counter goes up.',
	},
	render: () => ({ template: '<radio-group-next-controlled-story />' }),
};
