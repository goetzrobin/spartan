import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { email, form, FormField, FormRoot, minLength, required } from '@angular/forms/signals';
import { BrnForm, type BrnFormSubmitDetails } from '@spartan-ng/brain/field-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox-next';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { HlmInputImports } from '@spartan-ng/helm/input-next';
import { HlmRadioGroupImports } from '@spartan-ng/helm/radio-group-next';
import { HlmSwitch } from '@spartan-ng/helm/switch-next';
import { HlmTextarea } from '@spartan-ng/helm/textarea-next';
import { argsToTemplate, defineStories, type Story } from '../src/story';

type FieldNextValidationMode = 'onSubmit' | 'onBlur' | 'onChange';

@Component({
	selector: 'field-next-native-validation-story',
	imports: [HlmFieldImports, HlmInputImports, HlmButton, BrnForm, JsonPipe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm class="w-full max-w-md" [validationMode]="validationMode()" (formSubmit)="submit($event)">
			<div hlmFieldGroup>
				<div hlmField name="email">
					<label hlmFieldLabel>Email</label>
					<input hlmInput type="email" required placeholder="you@example.com" />
					<p hlmFieldDescription>We will send the receipt here.</p>
					<hlm-field-error match="valueMissing">Email must be entered.</hlm-field-error>
					<hlm-field-error match="typeMismatch">Enter a valid email address.</hlm-field-error>
				</div>
				<div hlmField name="username">
					<label hlmFieldLabel>Username</label>
					<input hlmInput required minlength="3" placeholder="john_doe_99" />
					<hlm-field-error match="valueMissing">Username must be entered.</hlm-field-error>
					<hlm-field-error match="tooShort">Username must be at least 3 characters.</hlm-field-error>
				</div>
				<div hlmField orientation="horizontal">
					<button hlmBtn type="submit">Submit</button>
					<button hlmBtn variant="outline" type="reset">Reset</button>
				</div>
			</div>
		</form>
		<p class="mt-4 text-sm" data-testid="submitted">{{ submitted() | json }}</p>
	`,
})
class FieldNextNativeValidationStory {
	public readonly validationMode = input<FieldNextValidationMode>('onSubmit');
	protected readonly submitted = signal<unknown>(null);

	protected submit(details: BrnFormSubmitDetails): void {
		this.submitted.set(details.values);
	}
}

@Component({
	selector: 'field-next-reactive-form-story',
	imports: [HlmFieldImports, HlmInputImports, HlmCheckbox, HlmButton, ReactiveFormsModule, JsonPipe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form class="w-full max-w-md" [formGroup]="form" (ngSubmit)="submit()">
			<div hlmFieldGroup>
				<div hlmField>
					<label hlmFieldLabel>Email</label>
					<input hlmInput type="email" formControlName="email" placeholder="you@example.com" />
					<hlm-field-error validator="required">Email must be entered.</hlm-field-error>
					<hlm-field-error validator="email">Enter a valid email address.</hlm-field-error>
				</div>
				<div hlmField orientation="horizontal">
					<hlm-checkbox id="field-reactive-terms" formControlName="terms" />
					<label hlmFieldLabel for="field-reactive-terms" class="font-normal">I accept the terms.</label>
					<hlm-field-error>You must accept the terms.</hlm-field-error>
				</div>
				<div hlmField orientation="horizontal">
					<button hlmBtn type="submit">Submit</button>
					<button hlmBtn variant="outline" type="button" (click)="form.reset()">Reset</button>
				</div>
			</div>
		</form>
		<p class="mt-4 text-sm" data-testid="submitted">{{ submitted() | json }}</p>
	`,
})
class FieldNextReactiveFormStory {
	public readonly form = new FormGroup({
		email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
		terms: new FormControl(false, { nonNullable: true, validators: [Validators.requiredTrue] }),
	});
	protected readonly submitted = signal<unknown>(null);

	protected submit(): void {
		if (this.form.valid) this.submitted.set(this.form.getRawValue());
	}
}

@Component({
	selector: 'field-next-template-form-story',
	imports: [HlmFieldImports, HlmInputImports, HlmButton, FormsModule, JsonPipe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form class="w-full max-w-md" #ngForm="ngForm" (ngSubmit)="submit(ngForm.valid)">
			<div hlmFieldGroup>
				<div hlmField>
					<label hlmFieldLabel>Name</label>
					<input hlmInput name="name" required minlength="3" [(ngModel)]="name" />
					<hlm-field-error validator="required">Name must be entered.</hlm-field-error>
					<hlm-field-error validator="minlength">Name must be at least 3 characters.</hlm-field-error>
				</div>
				<div hlmField orientation="horizontal">
					<button hlmBtn type="submit">Submit</button>
				</div>
			</div>
		</form>
		<p class="mt-4 text-sm" data-testid="submitted">{{ submitted() | json }}</p>
	`,
})
class FieldNextTemplateFormStory {
	public readonly name = signal('');
	protected readonly submitted = signal<unknown>(null);

	protected submit(valid: boolean | null): void {
		if (valid) this.submitted.set({ name: this.name() });
	}
}

@Component({
	selector: 'field-next-signal-form-story',
	imports: [HlmFieldImports, HlmInputImports, HlmButton, FormField, FormRoot, JsonPipe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form class="w-full max-w-md" [formRoot]="tree">
			<div hlmFieldGroup>
				<div hlmField>
					<label hlmFieldLabel>Email</label>
					<input hlmInput type="email" [formField]="tree.email" placeholder="you@example.com" />
					<hlm-field-error />
				</div>
				<div hlmField>
					<label hlmFieldLabel>Username</label>
					<input hlmInput [formField]="tree.username" placeholder="john_doe_99" />
					<hlm-field-error />
				</div>
				<div hlmField orientation="horizontal">
					<button hlmBtn type="submit">Submit</button>
				</div>
			</div>
		</form>
		<p class="mt-4 text-sm" data-testid="submitted">{{ submitted() | json }}</p>
	`,
})
class FieldNextSignalFormStory {
	public readonly model = signal({ email: '', username: '' });
	protected readonly submitted = signal<unknown>(null);
	public readonly tree = form(
		this.model,
		(path) => {
			required(path.email, { message: 'Email must be entered.' });
			email(path.email, { message: 'Enter a valid email address.' });
			required(path.username, { message: 'Username must be entered.' });
			minLength(path.username, 3, { message: 'Username must be at least 3 characters.' });
		},
		{
			submission: {
				action: () => {
					this.submitted.set(this.model());
					return Promise.resolve(null);
				},
			},
		},
	);
}

@Component({
	selector: 'field-next-disabled-fieldset-story',
	imports: [HlmFieldImports, HlmInputImports, HlmCheckbox, HlmSwitch, HlmButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="w-full max-w-md">
			<fieldset hlmFieldSet [disabled]="disabled()">
				<legend hlmFieldLegend>Shipping address</legend>
				<p hlmFieldDescription>Every field below follows the fieldset.</p>
				<div hlmFieldGroup>
					<div hlmField>
						<label hlmFieldLabel>Street</label>
						<input hlmInput placeholder="1 Main Street" />
					</div>
					<div hlmField orientation="horizontal">
						<hlm-checkbox id="field-fieldset-gift" />
						<label hlmFieldLabel for="field-fieldset-gift" class="font-normal">This is a gift</label>
					</div>
					<div hlmField orientation="horizontal">
						<hlm-switch id="field-fieldset-express" />
						<label hlmFieldLabel for="field-fieldset-express">Express delivery</label>
					</div>
				</div>
			</fieldset>
			<button hlmBtn variant="outline" type="button" class="mt-4" (click)="disabled.set(!disabled())">
				{{ disabled() ? 'Enable' : 'Disable' }} the fieldset
			</button>
		</div>
	`,
})
class FieldNextDisabledFieldsetStory {
	public readonly disabled = signal(true);
}

export default defineStories({
	title: 'Field Next',
	imports: [
		HlmFieldImports,
		HlmInputImports,
		HlmCheckbox,
		HlmSwitch,
		HlmTextarea,
		HlmButton,
		HlmRadioGroupImports,
		FieldNextNativeValidationStory,
		FieldNextReactiveFormStory,
		FieldNextTemplateFormStory,
		FieldNextSignalFormStory,
		FieldNextDisabledFieldsetStory,
	],
});

export const Default: Story = {
	render: () => ({
		template: `
			<div class="w-full max-w-md">
				<fieldset hlmFieldSet>
					<div hlmFieldGroup>
						<div hlmField>
							<label hlmFieldLabel for="field-fullname">Full name</label>
							<input hlmInput id="field-fullname" type="text" placeholder="John Doe" />
							<p hlmFieldDescription>This appears on invoices and emails.</p>
						</div>
						<div hlmField>
							<label hlmFieldLabel for="field-username">Username</label>
							<input hlmInput id="field-username" type="text" placeholder="john_doe_99" />
						</div>
					</div>
				</fieldset>
			</div>
		`,
	}),
};

export const WithInput: Story = {
	render: () => ({
		template: `
			<div class="w-full max-w-md">
				<fieldset hlmFieldSet>
					<div hlmFieldGroup>
						<div hlmField>
							<label hlmFieldLabel for="field-input-username">Username</label>
							<input hlmInput id="field-input-username" type="text" placeholder="Alex Cooper" />
							<p hlmFieldDescription>Choose a unique username for your account.</p>
						</div>
						<div hlmField>
							<label hlmFieldLabel for="field-input-password">Password</label>
							<p hlmFieldDescription>Must be at least 8 characters long.</p>
							<input hlmInput id="field-input-password" type="password" placeholder="••••••••" />
						</div>
					</div>
				</fieldset>
			</div>
		`,
	}),
};

export const WithCheckbox: Story = {
	render: () => ({
		template: `
			<div class="w-full max-w-md">
				<div hlmFieldGroup>
					<fieldset hlmFieldSet>
						<legend hlmFieldLegend variant="label">Show these items on the desktop</legend>
						<p hlmFieldDescription>Select the items you want to show on the desktop.</p>
						<div hlmFieldGroup class="gap-3">
							<div hlmField orientation="horizontal">
								<hlm-checkbox id="field-hard-disks" />
								<label hlmFieldLabel for="field-hard-disks" class="font-normal">Hard disks</label>
							</div>
							<div hlmField orientation="horizontal">
								<hlm-checkbox id="field-external-disks" />
								<label hlmFieldLabel for="field-external-disks" class="font-normal">External disks</label>
							</div>
							<div hlmField orientation="horizontal">
								<hlm-checkbox id="field-cds-dvds-ipods" />
								<label hlmFieldLabel for="field-cds-dvds-ipods" class="font-normal">CDs, DVDs, and IPods</label>
							</div>
							<div hlmField orientation="horizontal">
								<hlm-checkbox id="field-connected-servers" />
								<label hlmFieldLabel for="field-connected-servers" class="font-normal">Connected servers</label>
							</div>
						</div>
					</fieldset>
					<hlm-field-separator />
					<div hlmField orientation="horizontal">
						<hlm-checkbox id="field-sync-desktop-documents" defaultChecked />
						<div hlmFieldContent>
							<label hlmFieldLabel for="field-sync-desktop-documents">Sync Desktop & Documents folders</label>
							<p hlmFieldDescription>
								Your Desktop & Documents folders are being synced with iCloud Drive. You can access them from other
								devices.
							</p>
						</div>
					</div>
				</div>
			</div>
		`,
	}),
};

export const WithSwitch: Story = {
	render: () => ({
		template: `
			<div class="w-full max-w-md">
				<div hlmField orientation="horizontal">
					<div hlmFieldContent>
						<label hlmFieldLabel for="field-2fa">Multi-factor authentication</label>
						<p hlmFieldDescription>
							Enable multi-factor authentication. If you do not have a two-factor device, you can use a one-time code
							sent to your email.
						</p>
					</div>
					<hlm-switch id="field-2fa" />
				</div>
			</div>
		`,
	}),
};

export const WithRadio: Story = {
	render: () => ({
		template: `
			<div class="w-full max-w-md">
				<fieldset hlmFieldSet>
					<legend hlmFieldLegend variant="label">Subscription Plan</legend>
					<p hlmFieldDescription>Yearly and lifetime plans offer significant savings.</p>
					<hlm-radio-group defaultValue="monthly">
						<div hlmField orientation="horizontal">
							<hlm-radio value="monthly" id="plan-monthly" />
							<label hlmFieldLabel for="plan-monthly" class="font-normal">Monthly ($9.99/month)</label>
						</div>
						<div hlmField orientation="horizontal">
							<hlm-radio value="yearly" id="plan-yearly" />
							<label hlmFieldLabel for="plan-yearly" class="font-normal">Yearly ($99.99/year)</label>
						</div>
						<div hlmField orientation="horizontal">
							<hlm-radio value="lifetime" id="plan-lifetime" />
							<label hlmFieldLabel for="plan-lifetime" class="font-normal">Lifetime ($299.99/lifetime)</label>
						</div>
					</hlm-radio-group>
				</fieldset>
			</div>
		`,
	}),
};

export const WithTextarea: Story = {
	render: () => ({
		template: `
			<div class="w-full max-w-md">
				<fieldset hlmFieldSet>
					<div hlmFieldGroup>
						<div hlmField>
							<label hlmFieldLabel for="field-comments">Comments</label>
							<p hlmFieldDescription>Please provide any additional information.</p>
							<textarea hlmTextarea class="resize-none" id="field-comments" rows="4"></textarea>
						</div>
					</div>
				</fieldset>
			</div>
		`,
	}),
};

export const WithError: Story = {
	render: () => {
		const form = new FormGroup({
			email: new FormControl('', { validators: [Validators.required, Validators.email] }),
			username: new FormControl('', { validators: [Validators.required, Validators.minLength(3)] }),
		});
		return {
			props: {
				form,
			},
			template: `
			<div class="w-full max-w-md">
			<form [formGroup]="form">
				<fieldset hlmFieldSet>
					<div hlmFieldGroup>
						<div hlmField validationMode="onBlur">
							<label hlmFieldLabel>Email</label>
							<input hlmInput id="field-email-error" type="email" formControlName="email" />
							<hlm-field-error validator="required">Email must be entered.</hlm-field-error>
							<hlm-field-error validator="email">Enter a valid email address.</hlm-field-error>
						</div>
						<div hlmField validationMode="onBlur">
							<label hlmFieldLabel>Username</label>
							<input hlmInput id="field-username-error" type="text" formControlName="username" />
							<hlm-field-error validator="required">Username must be entered.</hlm-field-error>
							<hlm-field-error validator="minlength">Username must be at least 3 characters.</hlm-field-error>
						</div>
					</div>
				</fieldset>
				<div class="mt-3 flex gap-2">
					<button id="validate" hlmBtn type="button" (click)="form.markAllAsTouched()">Validate</button>
					<button hlmBtn variant="outline" type="button" (click)="form.reset()">Reset</button>
				</div>
			</form>
			</div>
		`,
		};
	},
	imports: [ReactiveFormsModule],
};

export const FieldGroup: Story = {
	render: () => ({
		template: `
			<div class="w-full max-w-md">
				<div hlmFieldGroup>
					<fieldset hlmFieldSet>
						<legend hlmFieldLegend variant="label">Response</legend>
						<p hlmFieldDescription>
							Get notified when ChatGPT responds to requests that take time, like research or image generation.
						</p>
						<div hlmFieldGroup data-slot="checkbox-group">
							<div hlmField orientation="horizontal">
								<hlm-checkbox id="field-group-push-notifications" disabled defaultChecked />
								<label hlmFieldLabel for="field-group-push-notifications" class="font-normal">Push notifications</label>
							</div>
						</div>
					</fieldset>
					<hlm-field-separator />
					<fieldset hlmFieldSet>
						<legend hlmFieldLegend variant="label">Tasks</legend>
						<p hlmFieldDescription>
							Get notified when tasks you've created have updates.
							<a href="#">Manage tasks</a>
						</p>
						<div hlmFieldGroup class="gap-3" data-slot="checkbox-group">
							<div hlmField orientation="horizontal">
								<hlm-checkbox id="field-group-push-task" />
								<label hlmFieldLabel for="field-group-push-task" class="font-normal">Push notifications</label>
							</div>
							<div hlmField orientation="horizontal">
								<hlm-checkbox id="field-group-email-task" />
								<label hlmFieldLabel for="field-group-email-task" class="font-normal">Email notifications</label>
							</div>
						</div>
					</fieldset>
				</div>
			</div>
		`,
	}),
};

export const ComplexForm: Story = {
	render: () => ({
		template: `
			<div class="w-full max-w-md">
				<form>
					<div hlmFieldGroup>
						<fieldset hlmFieldSet>
							<legend hlmFieldLegend>Payment Method</legend>
							<p hlmFieldDescription>All transactions are secure and encrypted</p>

							<div hlmFieldGroup>
								<div hlmField>
									<label hlmFieldLabel for="field-complex-name-on-card">Name on card</label>
									<input hlmInput placeholder="John Doe" id="field-complex-name-on-card" />
								</div>
								<div hlmField class="col-span-2">
									<label hlmFieldLabel for="field-complex-card-number">Card number</label>
									<input hlmInput placeholder="1234 1234 1234 1234" id="field-complex-card-number" />
									<p hlmFieldDescription>Enter your 16-digit card number without spaces or dashes.</p>
								</div>
								<div class="grid grid-cols-3 gap-4">
									<div hlmField>
										<label hlmFieldLabel for="field-complex-expiration-month">Month</label>
										<input hlmInput placeholder="MM" inputmode="numeric" id="field-complex-expiration-month" />
									</div>
									<div hlmField>
										<label hlmFieldLabel for="field-complex-expiration-year">Year</label>
										<input hlmInput placeholder="YYYY" inputmode="numeric" id="field-complex-expiration-year" />
									</div>
									<div hlmField>
										<label hlmFieldLabel for="field-complex-cvv">CVV</label>
										<input hlmInput placeholder="123" id="field-complex-cvv" />
									</div>
								</div>
							</div>
						</fieldset>
						<hlm-field-separator />
						<fieldset hlmFieldSet>
							<legend hlmFieldLegend>Billing Address</legend>
							<p hlmFieldDescription>The billing address associated with your payment method</p>
							<div hlmFieldGroup>
								<div hlmField orientation="horizontal">
									<hlm-checkbox id="field-complex-billing-address" defaultChecked />
									<label hlmFieldLabel for="field-complex-billing-address">Same as shipping address.</label>
								</div>
							</div>
						</fieldset>
						<fieldset hlmFieldSet>
							<div hlmFieldGroup>
								<div hlmField>
									<label hlmFieldLabel for="field-complex-comments">Comments</label>
									<textarea hlmTextarea class="resize-none" id="field-complex-comments" rows="4"></textarea>
								</div>
							</div>
						</fieldset>
						<div hlmField orientation="horizontal">
							<button hlmBtn type="button">Submit</button>
							<button hlmBtn variant="outline" type="button">Cancel</button>
						</div>
					</div>
				</form>
			</div>
		`,
	}),
};

export const HorizontalOrientation: Story = {
	render: () => ({
		template: `
			<div class="w-full max-w-md">
				<div hlmFieldGroup>
					<div hlmField orientation="horizontal">
						<hlm-switch id="field-horizontal-notifications" />
						<label hlmFieldLabel for="field-horizontal-notifications">Enable notifications</label>
					</div>
					<div hlmField orientation="horizontal">
						<hlm-checkbox id="field-horizontal-marketing" />
						<label hlmFieldLabel for="field-horizontal-marketing" class="font-normal">Receive marketing emails</label>
					</div>
					<div hlmField orientation="horizontal">
						<hlm-checkbox id="field-horizontal-updates" />
						<label hlmFieldLabel for="field-horizontal-updates" class="font-normal">Product updates</label>
					</div>
				</div>
			</div>
		`,
	}),
};

export const WithFieldContent: Story = {
	render: () => ({
		template: `
			<div class="w-full max-w-md">
				<div hlmFieldGroup class="gap-4">
					<div hlmField orientation="horizontal">
						<hlm-checkbox id="field-content-security-updates" defaultChecked />
						<div hlmFieldContent>
							<label hlmFieldLabel for="field-content-security-updates">Security Updates</label>
							<p hlmFieldDescription>Receive emails about your account security and important updates.</p>
						</div>
					</div>
					<div hlmField orientation="horizontal">
						<hlm-switch id="field-content-two-factor" />
						<div hlmFieldContent>
							<label hlmFieldLabel for="field-content-two-factor">Two-Factor Authentication</label>
							<p hlmFieldDescription>
								Add an extra layer of security to your account. You'll need to enter a code from your phone in addition
								to your password.
							</p>
						</div>
					</div>
				</div>
			</div>
		`,
	}),
};

export const WithFieldTitle: Story = {
	render: () => ({
		template: `
			<div class="w-full max-w-md">
				<fieldset hlmFieldSet>
					<div hlmFieldTitle>Account Settings</div>
					<p hlmFieldDescription>Manage your account preferences and security settings.</p>
					<div hlmFieldGroup>
						<div hlmField>
							<label hlmFieldLabel for="field-title-username">Username</label>
							<input hlmInput id="field-title-username" type="text" placeholder="johndoe" />
						</div>
						<div hlmField>
							<label hlmFieldLabel for="field-title-email">Email</label>
							<input hlmInput id="field-title-email" type="email" placeholder="john@example.com" />
						</div>
					</div>
				</fieldset>
			</div>
		`,
	}),
};

export const NativeValidation: Story<FieldNextNativeValidationStory> = {
	notes: {
		try: 'Press Submit with both fields empty, then type a short username and Tab away.',
		expect:
			'Submit is blocked, the first invalid field takes focus and both errors show. With validationMode onBlur the error follows each blur.',
	},
	args: {
		validationMode: 'onSubmit',
	},
	render: ({ ...args }) => ({
		props: args,
		template: `
			<field-next-native-validation-story ${argsToTemplate(args)} />
		`,
	}),
};

export const ReactiveForm: Story = {
	notes: {
		try: 'Focus the email field, Tab away, then press Submit.',
		expect: 'Leaving the field shows nothing; after Submit both errors show and the fields are marked invalid.',
	},
	render: () => ({
		template: `
			<field-next-reactive-form-story />
		`,
	}),
};

export const TemplateDrivenForm: Story = {
	notes: {
		try: 'Press Submit, then type three letters.',
		expect: 'Submit shows the required error; typing three letters clears it.',
	},
	render: () => ({
		template: `
			<field-next-template-form-story />
		`,
	}),
};

export const SignalForm: Story = {
	notes: {
		try: 'Press Submit, then fill both fields and press Submit again.',
		expect: 'The first Submit shows the messages from the signal form schema; the second submits the model.',
	},
	render: () => ({
		template: `
			<field-next-signal-form-story />
		`,
	}),
};

export const DisabledFieldset: Story = {
	notes: {
		try: 'Try the controls, then press the button below the fieldset.',
		expect: 'Every control is disabled and every field is marked disabled until the fieldset is enabled.',
	},
	render: () => ({
		template: `
			<field-next-disabled-fieldset-story />
		`,
	}),
};
