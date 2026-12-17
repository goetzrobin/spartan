import { computed } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import type { BrnAnchor } from './brn-popover-virtual-anchor';
import {
	type BrnInlinePopup,
	type BrnInlineRect,
	type BrnInlineState,
	brnInlineAimFor,
	brnInlineLineAt,
	brnInlineLines,
	brnInlineReference,
	nextBrnInline,
} from './model/brn-popover-inline';
import type { BrnTriggerId } from './model/brn-popover-model';
import type { BrnPopoverOwnerChange } from './model/brn-popover-owner-change';
import type { BrnSide } from './positioning/brn-placement';

export type BrnInlineReference = (anchor: BrnAnchor, trigger: BrnTriggerId | null, side: BrnSide) => BrnAnchor;

function rectsOf(element: Element): BrnInlineRect[] {
	return Array.from(element.getClientRects());
}

function lineAnchor(
	element: Element,
	state: BrnInlineState,
	trigger: BrnTriggerId | null,
	own: boolean,
	side: BrnSide,
): BrnAnchor {
	return {
		contextElement: element,
		getBoundingClientRect: () => {
			const rect = brnInlineReference(rectsOf(element), side, own ? brnInlineAimFor(state, trigger) : null);
			if (rect === null) return element.getBoundingClientRect();
			return DOMRect.fromRect({
				x: rect.left,
				y: rect.top,
				width: rect.right - rect.left,
				height: rect.bottom - rect.top,
			});
		},
	};
}

export class BrnPopoverInline {
	private readonly _program = brnProgram({
		initial: { kind: 'off' },
		update: nextBrnInline,
		run: () => undefined,
	});

	public readonly reference = computed((): BrnInlineReference | null => {
		const state = this._program.state();
		if (state.kind === 'off') return null;
		return (anchor, trigger, side) =>
			anchor instanceof Element
				? lineAnchor(anchor, state, trigger, this._triggerElement(trigger) === anchor, side)
				: anchor;
	});

	constructor(private readonly _triggerElement: (trigger: BrnTriggerId | null) => HTMLElement | null) {}

	public enable(): void {
		this._program.send({ type: 'enabled' });
	}

	public pointerOnTrigger(trigger: BrnTriggerId, element: Element, x: number, y: number, popup: BrnInlinePopup): void {
		const line = brnInlineLineAt(brnInlineLines(rectsOf(element)), x, y);
		this._program.send({ type: 'pointer-on-trigger', trigger, aim: { x, y, line }, popup });
	}

	public triggerFocused(): void {
		this._program.send({ type: 'trigger-focused' });
	}

	public ownerChanged(change: BrnPopoverOwnerChange): void {
		switch (change.kind) {
			case 'moved':
			case 'renamed':
			case 'unowned-open': {
				return;
			}
			case 'closing':
			case 'closed': {
				this._program.send({ type: change.kind });
				return;
			}
		}
	}
}
