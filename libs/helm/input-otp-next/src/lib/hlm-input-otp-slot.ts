import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, viewChild } from '@angular/core';
import { brnOptional, brnOptionalBoolean, type BrnUnset } from '@spartan-ng/brain/core';
import { BrnInputOtpInput } from '@spartan-ng/brain/input-otp-next';
import { classes, hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';

@Component({
	selector: 'hlm-input-otp-slot',
	exportAs: 'hlmInputOtpSlot',
	imports: [BrnInputOtpInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'data-slot': 'input-otp-slot',
		'[attr.data-active]': '_active()',
		'[attr.data-matches-spartan-invalid]': '_invalid()',
	},
	template: `
		<input
			brnInputOtpInput
			[class]="_inputClass()"
			[type]="type()"
			[pattern]="pattern()"
			[aria-invalid]="forceInvalid() ? true : ariaInvalid()"
			[attr.aria-describedby]="ariaDescribedby() ?? null"
			[aria-label]="ariaLabel()"
			[aria-labelledby]="ariaLabelledby()"
		/>
	`,
})
export class HlmInputOtpSlot {
	private readonly _input = viewChild.required(BrnInputOtpInput);

	public readonly inputClass = input<ClassValue>('');
	public readonly type = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly pattern = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly forceInvalid = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly ariaInvalid = input<boolean | undefined, unknown>(undefined, {
		alias: 'aria-invalid',
		transform: brnOptionalBoolean,
	});
	public readonly ariaLabel = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-label',
		transform: brnOptional,
	});
	public readonly ariaLabelledby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-labelledby',
		transform: brnOptional,
	});
	public readonly ariaDescribedby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-describedby',
		transform: brnOptional,
	});

	protected readonly _active = computed(() => (this._input().marks().active === '' ? 'true' : 'false'));
	protected readonly _invalid = computed(() => this._input().ariaInvalidAttribute());
	protected readonly _inputClass = computed(() =>
		hlm('size-full text-center outline-none disabled:cursor-not-allowed', this.inputClass()),
	);

	constructor() {
		classes(() => 'spartan-input-otp-slot relative flex items-center justify-center data-[active=true]:z-10');
	}
}
