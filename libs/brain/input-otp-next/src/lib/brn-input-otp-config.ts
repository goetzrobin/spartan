import { computed, type Provider, type Signal } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import type { BrnInputOtpValidationType } from './model/brn-input-otp-value';

export interface BrnInputOtpConfig {
	readonly validationType: BrnInputOtpValidationType;
	readonly autoComplete: string;
	readonly autoSubmit: boolean;
	readonly mask: boolean;
}

export const BRN_INPUT_OTP_DEFAULTS: BrnInputOtpConfig = {
	validationType: 'numeric',
	autoComplete: 'one-time-code',
	autoSubmit: false,
	mask: false,
};

const inputOtpConfig = brnConfig<BrnInputOtpConfig>('BrnInputOtpConfig', BRN_INPUT_OTP_DEFAULTS);

export function provideBrnInputOtpConfig(config: Partial<BrnInputOtpConfig>): Provider {
	return inputOtpConfig.provide(config);
}

export function injectBrnInputOtpConfig(): BrnInputOtpConfig {
	return inputOtpConfig.inject();
}

export interface BrnInputOtpConfigInputs {
	validationType(): BrnInputOtpValidationType | undefined;
	autoComplete(): string | undefined;
	autoSubmit(): boolean | undefined;
	mask(): boolean | undefined;
}

export interface BrnInputOtpSettings {
	readonly validationType: Signal<BrnInputOtpValidationType>;
	readonly autoComplete: Signal<string>;
	readonly autoSubmit: Signal<boolean>;
	readonly mask: Signal<boolean>;
}

export function injectBrnInputOtpSettings(inputs: BrnInputOtpConfigInputs): BrnInputOtpSettings {
	const config = injectBrnInputOtpConfig();
	return {
		validationType: computed(() => inputs.validationType() ?? config.validationType),
		autoComplete: computed(() => inputs.autoComplete() ?? config.autoComplete),
		autoSubmit: computed(() => inputs.autoSubmit() ?? config.autoSubmit),
		mask: computed(() => inputs.mask() ?? config.mask),
	};
}
