import { DestroyRef, Directive, type Provider, computed, inject, signal } from '@angular/core';
import { BrnPopover } from '@spartan-ng/brain/popover-next';

@Directive()
export class BrnDialogNesting {
	private readonly _parent = inject(BrnDialogNesting, { skipSelf: true, optional: true });
	public readonly popover = inject(BrnPopover);
	private readonly _children = signal<readonly BrnDialogNesting[]>([]);

	public readonly nested = this._parent !== null;
	public readonly count = computed((): number =>
		this._children()
			.filter((child) => child.popover.isOpen())
			.reduce((sum, child) => sum + 1 + child.count(), 0),
	);

	constructor() {
		const parent = this._parent;
		if (parent === null) return;
		parent._children.update((children) => [...children, this]);
		inject(DestroyRef).onDestroy(() => {
			parent._children.update((children) => children.filter((child) => child !== this));
		});
	}
}

@Directive({
	host: {
		'[attr.data-nested]': '_nesting.nested ? "" : null',
		'[attr.data-nested-dialog-open]': '_nesting.count() > 0 ? "" : null',
		'[style.--nested-dialogs]': '_nesting.count()',
	},
})
export class BrnDialogNestingHooks {
	protected readonly _nesting = inject(BrnDialogNesting);
}

export function provideBrnDialogPopover(): Provider {
	return { provide: BrnPopover, useFactory: () => inject(BrnDialogNesting, { optional: true })?.popover ?? null };
}
