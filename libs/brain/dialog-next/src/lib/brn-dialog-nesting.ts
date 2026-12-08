import { DestroyRef, Directive, type Provider, computed, inject, signal } from '@angular/core';
import { BRN_POPOVER_SURFACE, BrnPopover, type BrnPopoverSurface } from '@spartan-ng/brain/popover-next';

export interface BrnDialogBackdropOptions {
	readonly forceRender: boolean;
}

export const BRN_DIALOG_BACKDROP_DEFAULTS: BrnDialogBackdropOptions = { forceRender: false };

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

export function provideBrnNestedBackdrop(backdropClass: string, options: BrnDialogBackdropOptions): Provider {
	return {
		provide: BRN_POPOVER_SURFACE,
		useFactory: (): BrnPopoverSurface => {
			const nested = inject(BrnDialogNesting, { skipSelf: true, optional: true }) !== null;
			return { backdropClass: nested && !options.forceRender ? '' : backdropClass };
		},
	};
}
