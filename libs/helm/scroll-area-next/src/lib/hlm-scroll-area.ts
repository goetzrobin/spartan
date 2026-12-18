import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnScrollArea, BrnScrollAreaCorner, BrnScrollAreaViewport } from '@spartan-ng/brain/scroll-area-next';
import { classes } from '@spartan-ng/helm/utils';
import { HlmScrollBar } from './hlm-scroll-bar';

export const hlmScrollAreaClass = 'relative';

export const hlmScrollAreaViewportClass =
	'size-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1';

@Component({
	selector: 'hlm-scroll-area, [hlmScrollArea]',
	exportAs: 'hlmScrollArea',
	imports: [BrnScrollAreaViewport, BrnScrollAreaCorner, HlmScrollBar],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnScrollArea, inputs: ['overflowEdgeThreshold'] }],
	host: {
		'data-slot': 'scroll-area',
	},
	template: `
		<div brnScrollAreaViewport data-slot="scroll-area-viewport" [class]="_viewportClass">
			<ng-content />
		</div>
		<hlm-scroll-bar />
		<ng-content select="hlm-scroll-bar,[hlmScrollBar]" />
		<div brnScrollAreaCorner></div>
	`,
})
export class HlmScrollArea {
	protected readonly _viewportClass = hlmScrollAreaViewportClass;

	constructor() {
		classes(() => hlmScrollAreaClass);
	}
}
