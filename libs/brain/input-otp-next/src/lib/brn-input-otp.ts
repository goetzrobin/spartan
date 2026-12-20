import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnInputOtpHiddenInput } from './brn-input-otp-hidden-input';
import { BrnInputOtpRoot } from './brn-input-otp-root';

@Component({
	selector: 'brn-input-otp',
	exportAs: 'brnInputOtp',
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
	template: `
		<ng-content />
		<brn-input-otp-hidden-input />
	`,
})
export class BrnInputOtp {}
