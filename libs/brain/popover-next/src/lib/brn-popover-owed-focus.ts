import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, NgZone, inject } from '@angular/core';
import { type BrnTimeCommand, BrnTimeExecutor, brnProgram } from '@spartan-ng/brain/core';
import { brnActiveFocus, brnFocusFree } from './brn-popover-active-focus';
import { firstTabbable, returnFocusOptions } from './brn-popover-focus-targets';
import type { BrnFinalFocusWhen, BrnFocusRing } from './model/brn-popover-focus-model';
import {
	type BrnOwedFocusCommand,
	type BrnOwedFocusEvent,
	type BrnOwedFocusState,
	brnOwedFocusFrameEnded,
	nextBrnOwedFocus,
} from './model/brn-popover-owed-focus';

export interface BrnFocusReturn {
	readonly to:
		| { readonly kind: 'first-connected'; readonly elements: () => readonly (HTMLElement | null)[] }
		| { readonly kind: 'within'; readonly element: HTMLElement };
	readonly popup: HTMLElement | null;
	readonly when: BrnFinalFocusWhen;
	readonly ring: BrnFocusRing;
}

@Injectable({ providedIn: 'root' })
export class BrnPopoverOwedFocus {
	private readonly _document = inject(DOCUMENT);
	private readonly _time = new BrnTimeExecutor<Extract<BrnTimeCommand<object>, { type: 'after-frame' }>>({
		destroyRef: inject(DestroyRef),
		zone: inject(NgZone),
		finished: ({ token, outcome }) => {
			this._program.send(brnOwedFocusFrameEnded(token, outcome));
		},
	});
	private readonly _program = brnProgram<
		BrnOwedFocusState<object, BrnFocusReturn>,
		BrnOwedFocusEvent<object, BrnFocusReturn>,
		BrnOwedFocusCommand<object, BrnFocusReturn>,
		null
	>({
		initial: { owed: [] },
		update: nextBrnOwedFocus,
		run: (command) => {
			this._run(command);
		},
	});

	public owe(by: object, focus: BrnFocusReturn): void {
		this._program.send({ type: 'focus-owed', by, focus });
	}

	public withdraw(by: object): void {
		this._program.send({ type: 'focus-withdrawn', by });
	}

	private _run(command: BrnOwedFocusCommand<object, BrnFocusReturn>): void {
		switch (command.type) {
			case 'await-frame': {
				this._time.run({ type: 'after-frame', token: command.by });
				return;
			}
			case 'cancel-frame': {
				this._time.cancel(command.by);
				return;
			}
			case 'move-focus': {
				this._move(command.focus);
				return;
			}
		}
	}

	private _move({ to, popup, when, ring }: BrnFocusReturn): void {
		if (when === 'lost' && !brnFocusFree(brnActiveFocus(this._document, popup))) return;
		switch (to.kind) {
			case 'first-connected': {
				to.elements()
					.find((element) => element?.isConnected)
					?.focus(returnFocusOptions(ring));
				return;
			}
			case 'within': {
				if (to.element.isConnected) firstTabbable(to.element).focus(returnFocusOptions(ring));
				return;
			}
		}
	}
}
