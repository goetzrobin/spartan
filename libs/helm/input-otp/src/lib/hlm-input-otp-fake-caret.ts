import { ChangeDetectionStrategy, Component } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Component({
	selector: 'hlm-input-otp-fake-caret',
	exportAs: 'hlmInputOtpFakeCaret',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="spartan-input-otp-caret-line"></div>
	`,
})
export class HlmInputOtpFakeCaret {
	constructor() {
		classes('spartan-input-otp-caret pointer-events-none absolute inset-0 flex items-center justify-center');
	}
}
