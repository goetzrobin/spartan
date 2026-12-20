import {
	Directive,
	Injector,
	type OnChanges,
	type OnDestroy,
	type SimpleChanges,
	forwardRef,
	inject,
	input,
} from '@angular/core';
import { brnOptionalMilliseconds } from '@spartan-ng/brain/popover-next';
import {
	BRN_TOOLTIP_GROUP_TIMEOUT_INPUT,
	BRN_TOOLTIP_PROVIDER,
	BrnTooltipGroup,
	type BrnTooltipProviderSettings,
} from './brn-tooltip.token';

@Directive({
	selector: '[brnTooltipProvider],brn-tooltip-provider',
	exportAs: 'brnTooltipProvider',
	providers: [
		{ provide: BrnTooltipGroup, useFactory: () => inject(BrnTooltipProvider).group },
		{ provide: BRN_TOOLTIP_PROVIDER, useExisting: forwardRef(() => BrnTooltipProvider) },
	],
})
export class BrnTooltipProvider implements OnChanges, OnDestroy, BrnTooltipProviderSettings {
	public readonly delay = input<number | undefined, unknown>(undefined, {
		transform: brnOptionalMilliseconds('delay'),
	});
	public readonly closeDelay = input<number | undefined, unknown>(undefined, {
		transform: brnOptionalMilliseconds('closeDelay'),
	});
	public readonly timeout = input<number | undefined, unknown>(undefined, {
		transform: brnOptionalMilliseconds('timeout'),
	});

	private readonly _groupInjector = Injector.create({
		parent: inject(Injector),
		providers: [{ provide: BRN_TOOLTIP_GROUP_TIMEOUT_INPUT, useValue: () => this.timeout() }, BrnTooltipGroup],
	});
	public readonly group = this._groupInjector.get(BrnTooltipGroup);

	ngOnChanges(changes: SimpleChanges<BrnTooltipProvider>): void {
		if (changes.timeout === undefined || changes.timeout.firstChange) return;
		this.group.send({ type: 'timeout-changed' });
	}

	ngOnDestroy(): void {
		this._groupInjector.destroy();
	}
}
