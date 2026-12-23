import { HlmInputOtp, HlmInputOtpGroup, HlmInputOtpSeparator, HlmInputOtpSlot } from '@spartan-ng/helm/input-otp';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmInputOtp>({
	title: 'Input OTP',
	component: HlmInputOtp,
	args: {},
	imports: [HlmInputOtp, HlmInputOtpGroup, HlmInputOtpSeparator, HlmInputOtpSlot],
	render: ({ ...args }) => ({
		props: args,
		template: `
		<label class="sr-only" for="code">Verification code</label>
		<hlm-input-otp inputId="code" length="6" [autofocus]="true">
			<div hlmInputOtpGroup>
				<hlm-input-otp-slot index="0" />
				<hlm-input-otp-slot index="1" />
				<hlm-input-otp-slot index="2" />
			</div>
			<hlm-input-otp-separator />
			<div hlmInputOtpGroup>
				<hlm-input-otp-slot index="3" />
				<hlm-input-otp-slot index="4" />
				<hlm-input-otp-slot index="5" />
			</div>
		</hlm-input-otp>
		`,
	}),
});

export const Default: Story<HlmInputOtp> = {
	args: {},
};

export const Masked: Story<HlmInputOtp> = {
	render: () => ({
		template: `
		<label class="sr-only" for="code">Verification code</label>
		<hlm-input-otp inputId="code" mask value="123456" length="6">
			<div hlmInputOtpGroup>
				<hlm-input-otp-slot index="0" />
				<hlm-input-otp-slot index="1" />
				<hlm-input-otp-slot index="2" />
			</div>
			<hlm-input-otp-separator />
			<div hlmInputOtpGroup>
				<hlm-input-otp-slot index="3" />
				<hlm-input-otp-slot index="4" />
				<hlm-input-otp-slot index="5" />
			</div>
		</hlm-input-otp>
		`,
	}),
};
