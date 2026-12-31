import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { HlmLabel } from '@spartan-ng/helm/label-next';
import { HlmTextarea } from '@spartan-ng/helm/textarea-next';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories<HlmTextarea>({
	title: 'Textarea Next',
	component: HlmTextarea,
	imports: [HlmTextarea, HlmLabel, HlmButton, FormsModule, ReactiveFormsModule, HlmFieldImports],
});

export const Default: Story<HlmTextarea> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
			<textarea aria-label="Message" hlmTextarea class="w-80" placeholder="Type your message here." ${argsToTemplate(args)}></textarea>
		`,
	}),
};

export const Disabled: Story<HlmTextarea> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
			<textarea aria-label="Message" hlmTextarea disabled class="w-80" placeholder="Type your message here." ${argsToTemplate(args)}></textarea>
		`,
	}),
};

export const Required: Story<HlmTextarea> = {
	render: ({ ...args }) => ({
		props: { value: '', ...args },
		template: `
			<textarea aria-label="Message *" hlmTextarea required [(ngModel)]="value" class="w-80" placeholder="Type your message here.*" ${argsToTemplate(args)}></textarea>
		`,
	}),
};

export const Error: Story<HlmTextarea> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
			<textarea aria-label="Message" hlmTextarea aria-invalid="true" class="w-80" placeholder="Type your message here.*" ${argsToTemplate(args)}></textarea>
		`,
	}),
};

export const WithButton: Story<HlmTextarea> = {
	render: ({ ...args }) => ({
		props: args,
		template: `
			<div class="w-80 grid gap-2">
				<textarea aria-label="Message" hlmTextarea placeholder="Type your message here." ${argsToTemplate(args)}></textarea>
				<button hlmBtn>Subscribe</button>
			</div>
		`,
	}),
};

export const WithHintAndError: Story<HlmTextarea> = {
	notes: {
		try: 'Focus the message field, Tab away, then press Validate.',
		expect: 'The error shows once the field was left, and Reset hides it again.',
	},
	render: () => ({
		props: {
			form: new FormGroup({
				message: new FormControl('', { validators: [Validators.required] }),
			}),
		},
		template: `
		<form [formGroup]="form" class="space-y-3 w-full max-w-sm">
			<div hlmField validationMode="onBlur">
				<label hlmFieldLabel>Message *</label>
				<textarea
					hlmTextarea
					id="textarea-hint"
					formControlName="message"
					class="w-full"
					rows="3"
					placeholder="Share your thoughts..."
				></textarea>

				<p hlmFieldDescription>Tell us what you’re working on so we can help.</p>

				<hlm-field-error>Please enter a message before continuing.</hlm-field-error>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<button hlmBtn type="button" (click)="form.markAllAsTouched()">Validate</button>
				<button hlmBtn variant="outline" type="button" (click)="form.reset()">Reset</button>
			</div>
		</form>
		`,
	}),
};
