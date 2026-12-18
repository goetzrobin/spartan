import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnInputOtpHiddenInput, BrnInputOtpRoot } from '@spartan-ng/brain/input-otp-next';
import { classes } from '@spartan-ng/helm/utils';

@Component({
	selector: 'hlm-input-otp',
	exportAs: 'hlmInputOtp',
	imports: [BrnInputOtpHiddenInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [
		{
			directive: BrnInputOtpRoot,
			inputs: [
				'length',
				'validationType',
				'normalizeValue',
				'inputMode',
				'autoComplete',
				'autoSubmit',
				'mask',
				'placeholder',
				'autofocus',
				'forceInvalid',
				'aria-labelledby',
				'aria-describedby',
			],
			outputs: ['valueComplete', 'valueCompleteDetails', 'valueInvalid', 'valueInvalidDetails'],
		},
	],
	host: { 'data-slot': 'input-otp' },
	template: `
		<ng-content />
		<brn-input-otp-hidden-input />
	`,
})
export class HlmInputOtp {
	constructor() {
		classes(() => 'spartan-input-otp flex items-center has-disabled:opacity-50');
	}
}
