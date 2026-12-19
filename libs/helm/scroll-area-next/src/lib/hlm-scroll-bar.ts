import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnScrollAreaScrollbar, BrnScrollAreaThumb } from '@spartan-ng/brain/scroll-area-next';
import { classes } from '@spartan-ng/helm/utils';

export const hlmScrollBarClass =
	'flex touch-none p-px transition-colors select-none data-horizontal:h-2.5 data-horizontal:flex-col data-horizontal:border-t data-horizontal:border-t-transparent data-vertical:h-full data-vertical:w-2.5 data-vertical:border-l data-vertical:border-l-transparent';

export const hlmScrollAreaThumbClass = 'relative flex-1 bg-border rounded-full';

@Component({
	selector: 'hlm-scroll-bar, [hlmScrollBar]',
	exportAs: 'hlmScrollBar',
	imports: [BrnScrollAreaThumb],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnScrollAreaScrollbar, inputs: ['orientation', 'keepMounted'] }],
	host: {
		'data-slot': 'scroll-area-scrollbar',
	},
	template: `
		<div brnScrollAreaThumb data-slot="scroll-area-thumb" [class]="_thumbClass"></div>
	`,
})
export class HlmScrollBar {
	protected readonly _thumbClass = hlmScrollAreaThumbClass;

	constructor() {
		classes(() => hlmScrollBarClass);
	}
}
