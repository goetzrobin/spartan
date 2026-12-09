import { Directive, input, numberAttribute } from '@angular/core';
import { BrnToggleGroup } from '@spartan-ng/brain/toggle-group-next';
import type { ToggleVariants } from '@spartan-ng/helm/toggle-next';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmToggleGroup } from './hlm-toggle-group.token';

@Directive({
	selector: '[hlmToggleGroup],hlm-toggle-group',
	exportAs: 'hlmToggleGroup',
	providers: [provideHlmToggleGroup(HlmToggleGroup)],
	hostDirectives: [
		{
			directive: BrnToggleGroup,
			inputs: ['multiple', 'nullable', 'orientation', 'loopFocus', 'compareWith'],
		},
	],
	host: {
		'data-slot': 'toggle-group',
		'[attr.data-variant]': 'variant()',
		'[attr.data-size]': 'size()',
		'[attr.data-spacing]': 'spacing()',
		'[style.--gap]': 'spacing()',
	},
})
export class HlmToggleGroup {
	public readonly variant = input<ToggleVariants['variant']>('default');
	public readonly size = input<ToggleVariants['size']>('default');
	public readonly spacing = input<number, unknown>(0, { transform: numberAttribute });

	constructor() {
		classes(
			() =>
				'spartan-toggle-group group/toggle-group flex w-fit flex-row items-center gap-[--spacing(var(--gap))] data-vertical:flex-col data-vertical:items-stretch',
		);
	}
}
