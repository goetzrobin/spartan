import { DestroyRef, Directive, type Provider, computed, inject } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_POPOVER_SURFACE,
	BrnPopover,
	type BrnPopoverAnnouncement,
	type BrnPopoverSurface,
} from '@spartan-ng/brain/popover-next';
import {
	type BrnDialogNestingCommand,
	type BrnDialogNestingEvent,
	type BrnDialogNestingState,
	brnDialogNestedChildren,
	brnDialogNestingHidden,
	nextBrnDialogNestingState,
} from './model/brn-dialog-nesting-model';

export interface BrnDialogBackdropOptions {
	readonly forceRender: boolean;
}

export const BRN_DIALOG_BACKDROP_DEFAULTS: BrnDialogBackdropOptions = { forceRender: false };

@Directive()
export class BrnDialogNesting {
	private readonly _parent = inject(BrnDialogNesting, { skipSelf: true, optional: true });
	public readonly popover = inject(BrnPopover);
	private readonly _program = brnProgram<
		BrnDialogNestingState<BrnDialogNesting>,
		BrnDialogNestingEvent<BrnDialogNesting>,
		BrnDialogNestingCommand,
		null
	>({
		initial: brnDialogNestingHidden(),
		update: (state, event) => nextBrnDialogNestingState(state, event),
		run: (command) => {
			this._parent?._nestedChanged(this, command.event);
		},
	});

	public readonly nested = this._parent !== null;
	public readonly count = computed((): number =>
		brnDialogNestedChildren(this._program.state()).reduce((sum, child) => sum + 1 + child.count(), 0),
	);

	constructor() {
		this.popover.behavior.add({
			announces: () => true,
			announced: (announcement) => {
				this._announced(announcement);
			},
		});
		const parent = this._parent;
		if (parent === null) return;
		inject(DestroyRef).onDestroy(() => {
			parent._nestedChanged(this, 'nested-closed');
		});
	}

	private _announced(announcement: BrnPopoverAnnouncement): void {
		switch (announcement.type) {
			case 'announce-opened': {
				this._program.send({ type: 'opened' });
				return;
			}
			case 'announce-closed': {
				this._program.send({ type: 'closed' });
				return;
			}
			case 'announce-hidden': {
				this._program.send({ type: 'hidden' });
				return;
			}
			case 'announce-positioned': {
				return;
			}
		}
	}

	private _nestedChanged(child: BrnDialogNesting, change: BrnDialogNestingCommand['event']): void {
		switch (change) {
			case 'nested-opened': {
				this._program.send({ type: 'nested-opened', child });
				return;
			}
			case 'nested-closed': {
				this._program.send({ type: 'nested-closed', child });
				return;
			}
		}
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

export function provideBrnDialogNestedBackdrop(backdropClass: string, options: BrnDialogBackdropOptions): Provider {
	return {
		provide: BRN_POPOVER_SURFACE,
		useFactory: (): BrnPopoverSurface => {
			const nested = inject(BrnDialogNesting, { skipSelf: true, optional: true }) !== null;
			return { backdropClass: nested && !options.forceRender ? '' : backdropClass };
		},
	};
}
