import { ChangeDetectionStrategy, Component, inject, Input, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import type { BrnSwitchRoot } from '@spartan-ng/brain/switch-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { HlmLabel } from '@spartan-ng/helm/label-next';
import { HlmSwitch, HlmSwitchImports } from '@spartan-ng/helm/switch-next';
import { argsToTemplate, defineStories, type Story } from '../src/story';

@Component({
	selector: 'hlm-switch-next-ng-model',
	imports: [HlmSwitch, FormsModule, HlmLabel],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label class="flex items-center" hlmLabel>
			test switch
			<hlm-switch [(ngModel)]="switchValue" id="testSwitchForm" (checkedChange)="handleChange($event)" />
		</label>

		<p data-testid="switchValue">{{ switchValue }}</p>
		<p data-testid="changedValue">{{ changedValueTo }}</p>
	`,
})
class SwitchNextForm {
	@Input()
	public switchValue = false;

	protected changedValueTo: boolean | undefined;

	handleChange(value: boolean) {
		this.changedValueTo = value;
	}
}

@Component({
	selector: 'switch-next-hint-error-story',
	imports: [HlmSwitch, HlmFieldImports, HlmButton, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form" class="w-full max-w-sm">
			<hlm-field-group>
				<hlm-field validationMode="onBlur">
					<label id="test-switch-label" hlmFieldLabel>Test Switch</label>
					<hlm-switch formControlName="test" class="ml-2" id="test-switch-label-with-aria" />
					<p hlmFieldDescription>This is a test switch.</p>

					<hlm-field-error>Test switch must be enabled.</hlm-field-error>
				</hlm-field>

				<hlm-field orientation="horizontal">
					<button hlmBtn type="button" (click)="form.markAllAsTouched()">Validate</button>
					<button hlmBtn variant="outline" type="button" (click)="form.reset()">Reset</button>
				</hlm-field>
			</hlm-field-group>
		</form>
	`,
})
class SwitchNextHintErrorStory {
	private readonly _fb = inject(FormBuilder);
	public readonly form = this._fb.group({ test: [false, Validators.requiredTrue] });
}

@Component({
	selector: 'switch-next-native-form-story',
	imports: [HlmSwitch, HlmLabel, HlmButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form class="flex flex-col items-start gap-4" (submit)="submit($event)">
			<div class="flex items-center gap-2">
				<hlm-switch id="marketing" name="marketing" value="yes" uncheckedValue="no" />
				<label for="marketing" hlmLabel>Marketing emails</label>
			</div>
			<div class="flex items-center gap-2">
				<hlm-switch id="terms" name="terms" required />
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
class SwitchNextNativeFormStory {
	protected readonly submitted = signal('nothing submitted');

	protected submit(event: SubmitEvent): void {
		event.preventDefault();
		const data = new FormData(event.currentTarget as HTMLFormElement);
		this.submitted.set(`marketing=${String(data.get('marketing'))} terms=${String(data.get('terms'))}`);
	}
}

@Component({
	selector: 'switch-next-controlled-story',
	imports: [HlmSwitch, HlmLabel],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="flex flex-col gap-4">
			<div class="flex items-center gap-2">
				<hlm-switch id="locked" [checked]="locked()" (checkedChangeDetails)="ask($event)" />
				<label for="locked" hlmLabel>Lock (asks before it unlocks)</label>
			</div>
			<div class="flex items-center gap-2">
				<hlm-switch id="allow" [(checked)]="allow" />
				<label for="allow" hlmLabel>Allow unlocking</label>
			</div>
			<p data-testid="asked">asked {{ asked() }} times</p>
		</div>
	`,
})
class SwitchNextControlledStory {
	protected readonly locked = signal(true);
	protected readonly allow = signal(false);
	protected readonly asked = signal(0);

	protected ask(details: BrnFormControlChangeDetails<boolean>): void {
		this.asked.update((count) => count + 1);
		if (!details.value && !this.allow()) {
			details.cancel();
			return;
		}
		this.locked.set(details.value);
	}
}

export default defineStories<BrnSwitchRoot>({
	title: 'Switch Next',
	component: HlmSwitch,
	imports: [
		HlmSwitchImports,
		HlmLabel,
		SwitchNextForm,
		SwitchNextHintErrorStory,
		SwitchNextNativeFormStory,
		SwitchNextControlledStory,
		FormsModule,
	],
});

export const Default: Story<BrnSwitchRoot> = {
	notes: {
		try: 'Click the switch, then Tab to it and press Space and Enter.',
		expect: 'Every click and key press toggles it. The focus ring shows only for the keyboard.',
	},
	render: () => ({
		template: `
       <hlm-switch id='testSwitchDefault' aria-label='test switch' />
    `,
	}),
};

export const InsideLabel: Story<BrnSwitchRoot> = {
	notes: {
		try: 'Click the label text.',
		expect: 'The switch toggles and takes its name from the label.',
	},
	render: () => ({
		template: `
      <label class='flex items-center' hlmLabel> Test Switch
        <hlm-switch class='ml-2' id='testSwitchInsideLabel' />
      </label>
    `,
	}),
};

export const LabeledWithAriaLabeledBy: Story<BrnSwitchRoot> = {
	notes: {
		try: 'Click the label next to the switch.',
		expect: 'The switch toggles; the label is linked with for and aria-labelledby.',
	},
	render: () => ({
		template: `
      <div class='flex items-center'>
        <label id='testSwitchLabel' for='testSwitchLabeledWithAria' hlmLabel> Test Switch </label>
        <hlm-switch class='ml-2' id='testSwitchLabeledWithAria' aria-labelledby='testSwitchLabel' />
      </div>
    `,
	}),
};

export const Disabled: Story<BrnSwitchRoot> = {
	notes: {
		try: 'Click the switch and its label, then press Tab.',
		expect: 'Nothing toggles, the switch is dimmed and Tab skips it.',
	},
	render: () => ({
		template: `
      <div class='flex items-center'>
         <label id='testSwitchLabel' for='testSwitchDisabled' hlmLabel> Disabled Switch </label>
       <hlm-switch  disabled="true" class='ml-2' id='testSwitchDisabled' aria-labelledby='testSwitchLabel' />
      </div>
    `,
	}),
};

export const ReadOnly: Story<BrnSwitchRoot> = {
	notes: {
		try: 'Tab to the switch, press Space, then click it.',
		expect: 'It takes focus and stays on: a read-only switch cannot be changed by the user.',
	},
	render: () => ({
		template: `
      <div class='flex items-center gap-2'>
        <hlm-switch readonly defaultChecked id='testSwitchReadOnly' />
        <label for='testSwitchReadOnly' hlmLabel> Read-only Switch </label>
      </div>
    `,
	}),
};

export const Small: Story<BrnSwitchRoot> = {
	notes: {
		try: 'Compare the two switches and toggle both.',
		expect: 'The first is the small size, the second the default size; both toggle.',
	},
	render: () => ({
		template: `
      <div class='flex items-center gap-4'>
        <hlm-switch size='sm' aria-label='small switch' />
        <hlm-switch aria-label='default switch' />
      </div>
    `,
	}),
};

export const Form: Story<SwitchNextForm> = {
	notes: {
		try: 'Toggle the switch, then Tab away from it.',
		expect: 'Both values below follow the switch, and the form control is touched after focus leaves.',
	},
	render: () => ({
		template: `
    <hlm-switch-next-ng-model />
    `,
	}),
};

export const FormTrue: Story<SwitchNextForm> = {
	notes: {
		try: 'Look at the switch, then toggle it.',
		expect: 'It starts on because the model is true, and the model follows every toggle.',
	},
	args: {
		switchValue: true,
	},
	render: ({ ...args }) => ({
		props: args,
		template: `
    <hlm-switch-next-ng-model  ${argsToTemplate(args)} />
    `,
	}),
};

export const WithHintAndError: Story<BrnSwitchRoot> = {
	notes: {
		try: 'Press Validate, turn the switch on, then press Reset.',
		expect: 'Validate shows the error and the invalid ring; turning it on clears them; Reset turns it off.',
	},
	render: () => ({
		template: '<switch-next-hint-error-story />',
	}),
};

export const NativeForm: Story<BrnSwitchRoot> = {
	notes: {
		try: 'Press Submit, turn both switches on, press Submit again, then press Reset.',
		expect:
			'The first submit is blocked by the required switch. With both on it submits marketing=yes terms=on. Reset leaves the switches as they are, as in Base UI.',
	},
	render: () => ({
		template: '<switch-next-native-form-story />',
	}),
};

export const Controlled: Story<BrnSwitchRoot> = {
	notes: {
		try: 'Click the lock, turn on "Allow unlocking", then click the lock again.',
		expect: 'The first click is canceled and the lock stays on; once allowed, the lock turns off.',
	},
	render: () => ({
		template: '<switch-next-controlled-story />',
	}),
};
