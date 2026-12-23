import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { HlmInput } from '@spartan-ng/helm/input-next';
import { HlmLabel } from '@spartan-ng/helm/label-next';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories<HlmInput>({
	title: 'Input Next',
	component: HlmInput,
	imports: [HlmInput, HlmLabel, HlmButton, FormsModule, ReactiveFormsModule, HlmFieldImports],
});

export const Default: Story<HlmInput> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
    <input aria-label='Email' class='w-80' hlmInput ${argsToTemplate(args)} type='email' placeholder='Email'/>
    `,
	}),
};

export const File: Story<HlmInput> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
    <div class="grid w-full max-w-sm items-center gap-1.5">
      <label hlmLabel for="picture">Picture</label>
      <input class='w-80' hlmInput ${argsToTemplate(args)} id="picture" type="file" />
    </div>`,
	}),
};

export const Disabled: Story<HlmInput> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
    <input aria-label='Email' disabled class='w-80' hlmInput ${argsToTemplate(args)} type='email' placeholder='Email'/>
    `,
	}),
};

export const Required: Story<HlmInput> = {
	render: ({ ...args }) => ({
		props: { value: '', ...args },
		template: `
    <input aria-label='Email *' [(ngModel)]="value" class='w-80' hlmInput ${argsToTemplate(args)} type='email' required placeholder='Email *'/>
    `,
	}),
};

export const Error: Story<HlmInput> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
    <input aria-label='Email' aria-invalid='true' class='w-80' hlmInput ${argsToTemplate(args)} type='email' placeholder='Email' />
    `,
	}),
};

export const WithButton: Story<HlmInput> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
    <div class="flex items-center w-full max-w-sm space-x-2">
    <input aria-label='Email' class='w-80' hlmInput ${argsToTemplate(args)} type='email' placeholder='Email'/>
    <button hlmBtn>Subscribe</button>
    </div>
    `,
	}),
};

export const WithHintAndError: Story<HlmInput> = {
	notes: {
		try: 'Focus the email field, Tab away, then press Validate.',
		expect: 'The error shows once the field was left, and Reset hides it again.',
	},
	render: () => ({
		props: {
			form: new FormGroup({
				email: new FormControl('', { validators: [Validators.required, Validators.email] }),
			}),
		},
		template: `
		<form [formGroup]="form" class="space-y-3 w-full max-w-sm">
			<div hlmField validationMode="onBlur">
				<label hlmFieldLabel>Email *</label>
				<input
					hlmInput
					id="input-hint"
					type="email"
					formControlName="email"
					placeholder="you@example.com"
					class="w-full"
				/>

				<p hlmFieldDescription>We’ll use this email for notifications.</p>

				<hlm-field-error>Enter a valid email address to continue.</hlm-field-error>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<button hlmBtn type="button" (click)="form.markAllAsTouched()">Validate</button>
				<button hlmBtn variant="outline" type="button" (click)="form.reset()">Reset</button>
			</div>
		</form>
		`,
	}),
};
