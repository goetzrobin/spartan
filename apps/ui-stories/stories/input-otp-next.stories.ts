import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { BrnInputOtpRoot } from '@spartan-ng/brain/input-otp-next';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { HlmInputOtpImports } from '@spartan-ng/helm/input-otp-next';
import { defineStories, type Story } from '../src/story';

@Component({
	selector: 'hlm-input-otp-next-form',
	imports: [ReactiveFormsModule, HlmInputOtpImports, HlmFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmField>
			<label hlmFieldLabel>Verification code</label>
			<hlm-input-otp length="6" name="otp" [formControl]="code">
				<hlm-input-otp-group>
					<hlm-input-otp-slot />
					<hlm-input-otp-slot />
					<hlm-input-otp-slot />
				</hlm-input-otp-group>
				<hlm-input-otp-separator />
				<hlm-input-otp-group>
					<hlm-input-otp-slot />
					<hlm-input-otp-slot />
					<hlm-input-otp-slot />
				</hlm-input-otp-group>
			</hlm-input-otp>
			<p hlmFieldDescription>Enter the six-digit code we sent you.</p>
		</div>
		<p data-testid="value">{{ code.value }}</p>
	`,
})
class InputOtpNextForm {
	protected readonly code = new FormControl('', [Validators.required, Validators.minLength(6)]);
}

const SIX = `
	<hlm-input-otp-group>
		<hlm-input-otp-slot />
		<hlm-input-otp-slot />
		<hlm-input-otp-slot />
	</hlm-input-otp-group>
	<hlm-input-otp-separator />
	<hlm-input-otp-group>
		<hlm-input-otp-slot />
		<hlm-input-otp-slot />
		<hlm-input-otp-slot />
	</hlm-input-otp-group>
`;

export default defineStories<BrnInputOtpRoot>({
	title: 'Input OTP Next',
	imports: [HlmInputOtpImports, InputOtpNextForm],
	render: () => ({
		template: `<hlm-input-otp length="6" aria-label="One-time code">${SIX}</hlm-input-otp>`,
	}),
});

export const Default: Story<BrnInputOtpRoot> = {};

export const Separated: Story<BrnInputOtpRoot> = {
	render: () => ({
		template: `
			<hlm-input-otp length="6" aria-label="One-time code">
				<hlm-input-otp-group>
					<hlm-input-otp-slot />
					<hlm-input-otp-slot />
				</hlm-input-otp-group>
				<hlm-input-otp-separator />
				<hlm-input-otp-group>
					<hlm-input-otp-slot />
					<hlm-input-otp-slot />
				</hlm-input-otp-group>
				<hlm-input-otp-separator />
				<hlm-input-otp-group>
					<hlm-input-otp-slot />
					<hlm-input-otp-slot />
				</hlm-input-otp-group>
			</hlm-input-otp>
		`,
	}),
};

export const Masked: Story<BrnInputOtpRoot> = {
	render: () => ({
		template: `<hlm-input-otp mask defaultValue="123456" length="6" aria-label="One-time code">${SIX}</hlm-input-otp>`,
	}),
};

export const Alphanumeric: Story<BrnInputOtpRoot> = {
	render: () => ({
		template: `<hlm-input-otp validationType="alphanumeric" length="6" aria-label="Recovery code">${SIX}</hlm-input-otp>`,
	}),
};

export const Disabled: Story<BrnInputOtpRoot> = {
	render: () => ({
		template: `<hlm-input-otp disabled defaultValue="123" length="6" aria-label="One-time code">${SIX}</hlm-input-otp>`,
	}),
};

export const Form: Story<BrnInputOtpRoot> = {
	render: () => ({
		template: `<hlm-input-otp-next-form />`,
	}),
};
