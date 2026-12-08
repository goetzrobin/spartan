import { Directive, input } from '@angular/core';
import { BrnTabsList } from '@spartan-ng/brain/tabs-next';
import { classes } from '@spartan-ng/helm/utils';
import { cva, type VariantProps } from 'class-variance-authority';

export const listVariants = cva(
	'spartan-tabs-list group/tabs-list text-muted-foreground inline-flex w-fit items-center justify-center group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col',
	{
		variants: {
			variant: {
				default: 'bg-muted',
				line: 'gap-1 bg-transparent',
			},
		},
		defaultVariants: {
			variant: 'default',
		},
	},
);
type ListVariants = VariantProps<typeof listVariants>;

@Directive({
	selector: '[hlmTabsList],hlm-tabs-list',
	exportAs: 'hlmTabsList',
	hostDirectives: [{ directive: BrnTabsList, inputs: ['activateOnFocus', 'loopFocus'] }],
	host: {
		'data-slot': 'tabs-list',
		'[attr.data-variant]': 'variant()',
		'[style.position]': '"relative"',
	},
})
export class HlmTabsList {
	public readonly variant = input<ListVariants['variant']>('default');

	constructor() {
		classes(() => listVariants({ variant: this.variant() }));
	}
}
