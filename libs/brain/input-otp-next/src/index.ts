import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
export * from './lib/brn-input-otp';
export {
	BRN_INPUT_OTP_DEFAULTS,
	provideBrnInputOtpConfig,
	type BrnInputOtpConfig,
	type BrnInputOtpSettings,
} from './lib/brn-input-otp-config';
export { BRN_INPUT_OTP_ANDROID } from './lib/brn-input-otp-dom';
export * from './lib/brn-input-otp-hidden-input';
export * from './lib/brn-input-otp-input';
export * from './lib/brn-input-otp-root';
export * from './lib/brn-input-otp-token';
export * from './lib/model/brn-input-otp-model';
export * from './lib/model/brn-input-otp-steps';
export * from './lib/model/brn-input-otp-value';
export * from './lib/model/brn-input-otp-views';

import { BrnInputOtp } from './lib/brn-input-otp';
import { BrnInputOtpHiddenInput } from './lib/brn-input-otp-hidden-input';
import { BrnInputOtpInput } from './lib/brn-input-otp-input';
import { BrnInputOtpRoot } from './lib/brn-input-otp-root';

export const BrnInputOtpImports = [BrnInputOtp, BrnInputOtpRoot, BrnInputOtpInput, BrnInputOtpHiddenInput] as const;

export type BrnInputOtpChangeDetails = BrnFormControlChangeDetails<string>;
