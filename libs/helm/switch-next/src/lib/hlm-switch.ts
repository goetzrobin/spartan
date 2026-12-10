import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BrnSwitchButton, BrnSwitchInputs, BrnSwitchRoot } from '@spartan-ng/brain/switch-next';
import { hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';
import { HlmSwitchThumb } from './hlm-switch-thumb';

@Component({
	selector: 'hlm-switch',
	exportAs: 'hlmSwitch',
	imports: [BrnSwitchButton, BrnSwitchInputs, HlmSwitchThumb],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [
		{
			directive: BrnSwitchRoot,
			inputs: [
				'size',
				'value',
				'uncheckedValue',
				'forceInvalid',
				'toggleOnEnter',
				'tabIndex',
				'aria-label',
				'aria-labelledby',
				'aria-describedby',
			],
		},
	],
	host: {
		'data-slot': 'switch',
		class: 'contents',
	},
	template: `
		<button brnSwitchButton [class]="_computedClass()">
			<hlm-switch-thumb />
		</button>
		<brn-switch-inputs />
	`,
})
export class HlmSwitch {
	public readonly userClass = input<ClassValue>('', { alias: 'class' });
	protected readonly _computedClass = computed(() =>
		hlm(
			'spartan-switch group/switch inline-flex shrink-0 items-center transition-all outline-none data-disabled:cursor-not-allowed data-disabled:opacity-50',
			this.userClass(),
		),
	);
}
