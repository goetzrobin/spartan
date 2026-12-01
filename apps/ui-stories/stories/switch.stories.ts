import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnSwitch, BrnSwitchImports } from '@spartan-ng/brain/switch';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSwitch, HlmSwitchImports } from '@spartan-ng/helm/switch';

import { ChangeDetectionStrategy, Component, inject, Input } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { argsToTemplate, defineStories, type Story } from '../src/story';

@Component({
	selector: 'hlm-switch-ng-model',
	template: `
		<!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -->
		<label class="flex items-center" hlmLabel>
			test switch
			<hlm-switch [(ngModel)]="switchValue" inputId="testSwitchForm" (checkedChange)="handleChange($event)" />
		</label>

		<p data-testid="switchValue">{{ switchValue }}</p>
		<p data-testid="changedValue">{{ changedValueTo }}</p>
	`,
	imports: [HlmSwitch, FormsModule, HlmLabel],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class SwitchForm {
	@Input()
	public switchValue = false;

	protected changedValueTo: boolean | undefined;

	handleChange(value: boolean) {
		this.changedValueTo = value;
	}
}

@Component({
	selector: 'switch-hint-error-story',
	imports: [HlmSwitch, HlmFieldImports, HlmButton, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form" class="w-full max-w-sm">
			<hlm-field-group>
				<hlm-field>
					<label id="test-switch-label" hlmFieldLabel>Test Switch</label>
					<hlm-switch formControlName="test" class="ml-2" inputId="test-switch-label-with-aria" />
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
class SwitchHintErrorStory {
	private readonly _fb = inject(FormBuilder);
	public readonly form = this._fb.group({ test: [false, Validators.requiredTrue] });
}

export default defineStories<BrnSwitch>({
	title: 'Switch',
	component: BrnSwitch,
	imports: [BrnSwitchImports, HlmSwitchImports, HlmLabel, SwitchForm, SwitchHintErrorStory, FormsModule],
});

export const Default: Story<BrnSwitch> = {
	render: () => ({
		template: `
       <hlm-switch inputId='testSwitchDefault' aria-label='test switch' />
    `,
	}),
};

export const InsideLabel: Story<BrnSwitch> = {
	render: () => ({
		template: `
      <label class='flex items-center' hlmLabel> Test Switch
        <hlm-switch class='ml-2' inputId='testSwitchInsideLabel' />
      </label>
    `,
	}),
};

export const LabeledWithAriaLabeledBy: Story<BrnSwitch> = {
	render: () => ({
		template: `
      <div class='flex items-center'>
        <label id='testSwitchLabel' for='testSwitchLabeledWithAria' hlmLabel> Test Switch </label>
        <hlm-switch class='ml-2' inputId='testSwitchLabeledWithAria' aria-labelledby='testSwitchLabel' />
      </div>
    `,
	}),
};

export const Disabled: Story<BrnSwitch> = {
	render: () => ({
		template: `
      <div class='flex items-center'>
         <label id='testSwitchLabel' for='testSwitchDisabled' hlmLabel> Disabled Switch </label>
       <hlm-switch  disabled="true" class='ml-2' inputId='testSwitchDisabled' aria-labelledby='testSwitchLabel' />
      </div>
    `,
	}),
};
export const Form: Story<SwitchForm> = {
	render: () => ({
		template: `
    <hlm-switch-ng-model />
    `,
	}),
};

export const FormTrue: Story<SwitchForm> = {
	args: {
		switchValue: true,
	},
	render: ({ ...args }) => ({
		props: args,
		template: `
    <hlm-switch-ng-model  ${argsToTemplate(args)} />
    `,
	}),
};

export const WithHintAndError: Story<BrnSwitch> = {
	render: () => ({
		template: '<switch-hint-error-story />',
	}),
};
