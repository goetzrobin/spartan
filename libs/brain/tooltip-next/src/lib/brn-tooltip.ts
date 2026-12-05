import {
	Directive,
	type OnChanges,
	type OnDestroy,
	type SimpleChanges,
	booleanAttribute,
	inject,
	input,
} from '@angular/core';
import { BrnPopover, injectBrnPopover } from '@spartan-ng/brain/popover-next';
import { BrnTooltipGroup } from './brn-tooltip.token';

@Directive({
	selector: '[brnTooltip],brn-tooltip',
	exportAs: 'brnTooltip',
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: [
				'open',
				'defaultOpen',
				'triggerId',
				'defaultTriggerId',
				'side',
				'align',
				'sideOffset',
				'alignOffset',
				'collisionPadding',
				'keepMounted',
				'handle',
				'anchor',
			],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
})
export class BrnTooltip implements OnChanges, OnDestroy {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _popover = inject(BrnPopover);
	private readonly _group = inject(BrnTooltipGroup);
	private readonly _leaveGroup = this._group.add(this._popover.isOpen);
	private readonly _watch = this._popover.openChange.subscribe((open) => {
		if (!open) this._group.closed();
	});

	public readonly api = injectBrnPopover({ side: () => 'top' }, { name: 'BrnTooltip' });
	public readonly isOpen = this._popover.isOpen;

	ngOnChanges(changes: SimpleChanges<BrnTooltip>): void {
		if (changes.disabled !== undefined && this.disabled()) this.api.close();
	}

	ngOnDestroy(): void {
		this._watch.unsubscribe();
		this._leaveGroup();
	}
}
