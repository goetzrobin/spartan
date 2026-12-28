import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, NgZone, inject } from '@angular/core';
import { type BrnTimeCommand, BrnTimeExecutor, brnProgram } from '@spartan-ng/brain/core';
import { brnActiveFocus, brnFocusFree } from './brn-popover-active-focus';
import { firstTabbable, returnFocusOptions } from './brn-popover-focus-targets';
import type { BrnFinalFocusWhen, BrnFocusRing } from './model/brn-popover-focus-model';
import type { BrnTriggerId } from './model/brn-popover-model';
import {
	type BrnOwedFocusCommand,
	type BrnOwedFocusEvent,
	type BrnOwedFocusState,
	brnOwedFocusFrameEnded,
	nextBrnOwedFocus,
} from './model/brn-popover-owed-focus';

export type BrnOpenerReturn =
	| {
			readonly kind: 'trigger';
			readonly trigger: BrnTriggerId | null;
			readonly seenTrigger: HTMLElement | null;
			readonly seenBefore: HTMLElement | null;
	  }
	| { readonly kind: 'before-open'; readonly trigger: BrnTriggerId | null; readonly seenTrigger: HTMLElement | null };

export interface BrnFocusReturn {
	readonly to: BrnOpenerReturn | { readonly kind: 'within'; readonly element: HTMLElement };
	readonly popup: HTMLElement | null;
	readonly when: BrnFinalFocusWhen;
	readonly ring: BrnFocusRing;
}

export interface BrnOwedFocusOwner {
	openers(to: BrnOpenerReturn): readonly (HTMLElement | null)[];
}

const FRAME = {};

@Injectable({ providedIn: 'root' })
export class BrnPopoverOwedFocus {
	private readonly _document = inject(DOCUMENT);
	private readonly _time = new BrnTimeExecutor<Extract<BrnTimeCommand<object>, { type: 'after-frame' }>>({
		destroyRef: inject(DestroyRef),
		zone: inject(NgZone),
		finished: ({ outcome }) => {
			this._program.send(brnOwedFocusFrameEnded(outcome));
		},
	});
	private readonly _program = brnProgram<
		BrnOwedFocusState<BrnOwedFocusOwner, BrnFocusReturn>,
		BrnOwedFocusEvent<BrnOwedFocusOwner, BrnFocusReturn>,
		BrnOwedFocusCommand<BrnOwedFocusOwner, BrnFocusReturn>,
		null
	>({
		initial: { owed: [] },
		update: nextBrnOwedFocus,
		run: (command) => {
			this._run(command);
		},
	});

	public owe(by: BrnOwedFocusOwner, focus: BrnFocusReturn): void {
		this._program.send({ type: 'focus-owed', by, focus });
	}

	public withdraw(by: BrnOwedFocusOwner): void {
		this._program.send({ type: 'focus-withdrawn', by });
	}

	public moved(): void {
		this._program.send({ type: 'focus-moved' });
	}

	private _run(command: BrnOwedFocusCommand<BrnOwedFocusOwner, BrnFocusReturn>): void {
		switch (command.type) {
			case 'await-frame': {
				this._time.run({ type: 'after-frame', token: FRAME });
				return;
			}
			case 'cancel-frame': {
				this._time.cancel(FRAME);
				return;
			}
			case 'move-focus': {
				this._move(command.by, command.focus);
				return;
			}
		}
	}

	private _move(by: BrnOwedFocusOwner, { to, popup, when, ring }: BrnFocusReturn): void {
		if (when === 'lost' && !brnFocusFree(brnActiveFocus(this._document, popup))) return;
		switch (to.kind) {
			case 'trigger':
			case 'before-open': {
				by.openers(to)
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
