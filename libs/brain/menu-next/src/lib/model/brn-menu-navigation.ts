export type BrnMenuOrientation = 'vertical' | 'horizontal';

export type BrnMenuMove = 'next' | 'previous' | 'first' | 'last';

export type BrnMenuKeyAction = BrnMenuMove | 'open-submenu' | 'close-submenu';

export interface BrnMenuKeyContext {
	readonly orientation: BrnMenuOrientation;
	readonly parentOrientation: BrnMenuOrientation | null;
	readonly rtl: boolean;
}

export function brnMenuNextIndex(count: number, current: number, move: BrnMenuMove, loop: boolean): number {
	if (count <= 0) return -1;
	switch (move) {
		case 'first': {
			return 0;
		}
		case 'last': {
			return count - 1;
		}
		case 'next': {
			if (current < 0) return 0;
			if (current < count - 1) return current + 1;
			return loop ? 0 : current;
		}
		case 'previous': {
			if (current < 0) return count - 1;
			if (current > 0) return current - 1;
			return loop ? count - 1 : current;
		}
	}
}

const STEP_AFTER: Readonly<Record<BrnMenuMove, BrnMenuMove>> = {
	first: 'next',
	last: 'previous',
	next: 'next',
	previous: 'previous',
};

export function brnPointerMoved(event: { readonly movementX: number; readonly movementY: number }): boolean {
	return event.movementX !== 0 || event.movementY !== 0;
}

export function brnMenuNextFocusable(
	focusable: readonly boolean[],
	current: number,
	move: BrnMenuMove,
	loop: boolean,
): number {
	const count = focusable.length;
	const step = STEP_AFTER[move];
	let index = brnMenuNextIndex(count, current, move, loop);
	for (let tried = 0; index !== -1 && !focusable[index] && tried < count; tried++) {
		const next = brnMenuNextIndex(count, index, step, loop);
		if (next === index) return current;
		index = next;
	}
	return index !== -1 && focusable[index] ? index : current;
}

export function brnMenuEntryIndex(disabled: readonly boolean[], edge: 'first' | 'last'): number {
	return edge === 'first' ? disabled.indexOf(false) : disabled.lastIndexOf(false);
}

export type BrnMenuOpenHighlight = 'first' | 'last' | 'none';

export type BrnMenuEntryFocus =
	{ readonly kind: 'item'; readonly index: number } | { readonly kind: 'content' } | { readonly kind: 'engine' };

export function brnMenuEntryFocus(
	highlight: BrnMenuOpenHighlight | null,
	disabled: readonly boolean[],
): BrnMenuEntryFocus {
	if (highlight === null) return { kind: 'engine' };
	if (highlight === 'none') return { kind: 'content' };
	const index = brnMenuEntryIndex(disabled, highlight);
	return index === -1 ? { kind: 'content' } : { kind: 'item', index };
}

export interface BrnMenuSpan {
	readonly top: number;
	readonly bottom: number;
}

export function brnMenuRevealScrollTop(item: BrnMenuSpan, view: BrnMenuSpan, scrollTop: number): number {
	if (item.top < view.top) return scrollTop - (view.top - item.top);
	if (item.bottom > view.bottom) return scrollTop + Math.min(item.bottom - view.bottom, item.top - view.top);
	return scrollTop;
}

function submenuKeys(orientation: BrnMenuOrientation, rtl: boolean): { open: string; close: string } {
	if (orientation === 'horizontal') return { open: 'ArrowDown', close: 'ArrowUp' };
	return rtl ? { open: 'ArrowLeft', close: 'ArrowRight' } : { open: 'ArrowRight', close: 'ArrowLeft' };
}

function moveKeys(orientation: BrnMenuOrientation, rtl: boolean): { next: string; previous: string } {
	if (orientation === 'vertical') return { next: 'ArrowDown', previous: 'ArrowUp' };
	return rtl ? { next: 'ArrowLeft', previous: 'ArrowRight' } : { next: 'ArrowRight', previous: 'ArrowLeft' };
}

export function brnMenuKeyAction(
	key: string,
	onSubmenuTrigger: boolean,
	context: BrnMenuKeyContext,
): BrnMenuKeyAction | null {
	if (key === 'Home') return 'first';
	if (key === 'End') return 'last';
	const move = moveKeys(context.orientation, context.rtl);
	if (key === move.next) return 'next';
	if (key === move.previous) return 'previous';
	if (onSubmenuTrigger && key === submenuKeys(context.orientation, context.rtl).open) return 'open-submenu';
	if (context.parentOrientation !== null && key === submenuKeys(context.parentOrientation, context.rtl).close) {
		return 'close-submenu';
	}
	return null;
}
