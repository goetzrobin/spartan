import { Directive, type OnChanges, type SimpleChanges, forwardRef, inject, input } from '@angular/core';
import { brnOptionalMilliseconds } from '@spartan-ng/brain/popover-next';
import { BRN_TOOLTIP_PROVIDER, BrnTooltipGroup, type BrnTooltipProviderSettings } from './brn-tooltip.token';

@Directive({
	selector: '[brnTooltipProvider],brn-tooltip-provider',
	exportAs: 'brnTooltipProvider',
	providers: [BrnTooltipGroup, { provide: BRN_TOOLTIP_PROVIDER, useExisting: forwardRef(() => BrnTooltipProvider) }],
})
export class BrnTooltipProvider implements OnChanges, BrnTooltipProviderSettings {
	public readonly delay = input<number | undefined, unknown>(undefined, {
		transform: brnOptionalMilliseconds('delay'),
	});
	public readonly closeDelay = input<number | undefined, unknown>(undefined, {
		transform: brnOptionalMilliseconds('closeDelay'),
	});
	public readonly timeout = input<number | undefined, unknown>(undefined, {
		transform: brnOptionalMilliseconds('timeout'),
	});

	private readonly _group = inject(BrnTooltipGroup, { self: true });

	ngOnChanges(changes: SimpleChanges<BrnTooltipProvider>): void {
		if (changes.timeout === undefined || changes.timeout.firstChange) return;
		this._group.send({ type: 'timeout-changed' });
	}
}
