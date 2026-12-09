import { computed, Directive, input } from '@angular/core';
import { BrnToggle } from '@spartan-ng/brain/toggle-next';
import { toggleVariants, type ToggleVariants } from '@spartan-ng/helm/toggle-next';
import { classes } from '@spartan-ng/helm/utils';
import { injectHlmToggleGroup } from './hlm-toggle-group.token';

@Directive({
	selector: 'button[hlmToggleGroupItem]',
	exportAs: 'hlmToggleGroupItem',
	hostDirectives: [
		{
			directive: BrnToggle,
			inputs: ['value', 'aria-label', 'type'],
		},
	],
	host: {
		'data-slot': 'toggle-group-item',
		'[attr.data-variant]': '_variant()',
		'[attr.data-size]': '_size()',
		'[attr.data-spacing]': '_toggleGroup.spacing()',
	},
})
export class HlmToggleGroupItem {
	protected readonly _toggleGroup = injectHlmToggleGroup();

	public readonly variant = input<ToggleVariants['variant']>('default');
	public readonly size = input<ToggleVariants['size']>('default');

	protected readonly _variant = computed(() => this._toggleGroup.variant() || this.variant());
	protected readonly _size = computed(() => this._toggleGroup.size() || this.size());

	constructor() {
		classes(() => [
			'spartan-toggle-group-item shrink-0 focus:z-10 focus-visible:z-10 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:border-s-0 group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-s group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t',
			toggleVariants({
				variant: this._variant(),
				size: this._size(),
			}),
		]);
	}
}
