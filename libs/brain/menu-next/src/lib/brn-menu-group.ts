import {
	Directive,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	booleanAttribute,
	computed,
	contentChildren,
	inject,
	input,
} from '@angular/core';
import type { BrnOrientation } from '@spartan-ng/brain/core';
import { BrnPopoverIds } from '@spartan-ng/brain/popover-next';
import { BrnMenuStore } from './brn-menu-store';
import type { BrnMenuFilterEvent } from './model/brn-menu-focus-state';

@Directive({
	selector: '[brnMenuGroupLabel]',
	exportAs: 'brnMenuGroupLabel',
	host: {
		role: 'presentation',
		'[id]': 'labelId()',
		'[attr.aria-hidden]': 'ariaHidden()',
	},
})
export class BrnMenuGroupLabel {
	public readonly id = input<string | undefined>(undefined);
	public readonly ariaHidden = input<string | null>('true', { alias: 'aria-hidden' });

	private readonly _generatedId = inject(BrnPopoverIds).next('menu-group-label');
	public readonly group = brnRequiredGroup();
	public readonly labelId = computed(() => this.id() || this._generatedId);
}

function brnRequiredGroup(): BrnMenuGroup {
	const group = inject(BrnMenuGroup, { optional: true });
	if (group === null) {
		throw new Error(
			'BrnMenu: brnMenuGroupLabel must be placed inside an element with brnMenuGroup or brnMenuRadioGroup. ' +
				'The label names the group it is placed in. ' +
				'Fix: wrap it and its items in an element with `brnMenuGroup`.',
		);
	}
	return group;
}

@Directive({
	selector: '[brnMenuGroup]',
	exportAs: 'brnMenuGroup',
	host: {
		role: 'group',
		'[attr.aria-labelledby]': 'labelId()',
		'[hidden]': '_hidden()',
	},
})
export class BrnMenuGroup implements OnChanges, OnInit, OnDestroy {
	public readonly hidden = input<boolean, unknown>(false, { transform: booleanAttribute });

	public readonly menu = inject(BrnMenuStore, { optional: true });
	public readonly filterKey = inject(BrnPopoverIds).next('menu-group');
	protected readonly _hidden = computed(
		() => this.hidden() || (this.menu?.filter?.groupHidden(this.filterKey) ?? false),
	);
	private readonly _labels = contentChildren(BrnMenuGroupLabel, { descendants: true });
	public readonly labelId = computed(
		() =>
			this._labels()
				.filter((label) => label.group === this)
				.at(-1)
				?.labelId() ?? null,
	);

	ngOnChanges(): void {
		this.itemsChanged();
	}

	ngOnInit(): void {
		this._filtered({ type: 'group-registered', group: { key: this.filterKey, parent: null, retained: false } });
	}

	ngOnDestroy(): void {
		this._filtered({ type: 'group-removed', key: this.filterKey });
	}

	public itemsChanged(): void {
		if (this.menu !== null && this.menu.filter !== null) this.menu.send({ type: 'items-changed' });
	}

	private _filtered(event: Extract<BrnMenuFilterEvent<never>, { type: 'group-registered' | 'group-removed' }>): void {
		if (this.menu !== null && this.menu.filter !== null) this.menu.send({ type: 'filter', event });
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
	public readonly orientation = input<BrnOrientation>('horizontal');
}
