import { Directive, type OnDestroy, computed, inject, input, signal } from '@angular/core';
import { BrnPopoverIds } from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[brnMenuGroup]',
	exportAs: 'brnMenuGroup',
	host: {
		role: 'group',
		'[attr.aria-labelledby]': 'labelId()',
	},
})
export class BrnMenuGroup {
	public readonly labelId = signal<string | null>(null);
}

@Directive({
	selector: '[brnMenuGroupLabel]',
	exportAs: 'brnMenuGroupLabel',
	host: {
		role: 'presentation',
		'[id]': 'labelId()',
	},
})
export class BrnMenuGroupLabel implements OnDestroy {
	public readonly id = input<string | undefined>(undefined);

	private readonly _group = inject(BrnMenuGroup, { optional: true });
	private readonly _generatedId = inject(BrnPopoverIds).next('menu-group-label');
	public readonly labelId = computed(() => this.id() ?? this._generatedId);

	constructor() {
		this._group?.labelId.set(this.labelId());
	}

	ngOnDestroy(): void {
		if (this._group?.labelId() === this.labelId()) this._group.labelId.set(null);
	}
}

@Directive({
	selector: '[brnMenuSeparator]',
	exportAs: 'brnMenuSeparator',
	host: {
		role: 'separator',
		'[attr.aria-orientation]': 'orientation()',
		'[attr.data-orientation]': 'orientation()',
	},
})
export class BrnMenuSeparator {
	public readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
}
