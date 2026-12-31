import type { BrnModifierKey, BrnOrientation, BrnSequenceMove } from '@spartan-ng/brain/core';
import { brnNextIndex } from '@spartan-ng/brain/core/pure';
import type { BrnSide } from '@spartan-ng/brain/popover-next';

export type BrnMenuOrientation = BrnOrientation;

export type BrnMenuMove = BrnSequenceMove;

export type BrnMenuKeyAction = BrnMenuMove | 'open-submenu' | 'close-submenu';

export type BrnMenuEdge = 'first' | 'last';

export interface BrnMenuTriggerKeyContext {
	readonly orientation: BrnMenuOrientation;
	readonly side: BrnSide;
	readonly rtl: boolean;
}

export interface BrnMenuKeyContext {
	readonly orientation: BrnMenuOrientation;
	readonly parentOrientation: BrnMenuOrientation | null;
	readonly rtl: boolean;
}

const STEP_AFTER: Readonly<Record<BrnMenuMove, BrnMenuMove>> = {
	first: 'next',
	last: 'previous',
	next: 'next',
	previous: 'previous',
};

export type BrnMenuItemFocusability = 'enabled' | 'aria-disabled' | 'native-disabled';

export type BrnMenuReachVia = 'entry' | 'arrow' | 'arrow-skipping-disabled' | 'typeahead' | 'pointer';

export function brnMenuReachable(focusability: BrnMenuItemFocusability, via: BrnMenuReachVia): boolean {
	switch (focusability) {
		case 'enabled': {
			return true;
		}
		case 'aria-disabled': {
			return via !== 'entry' && via !== 'arrow-skipping-disabled';
		}
		case 'native-disabled': {
			return false;
		}
	}
}

export interface BrnMenuPress {
	readonly pointerType: string;
	readonly width: number;
	readonly height: number;
	readonly pressure: number;
	readonly detail: number;
	readonly buttons: number;
}

export function brnMenuVirtualPress(press: BrnMenuPress): boolean {
	if (press.width === 0 && press.height === 0) return true;
	if (press.pressure !== 0 || press.detail !== 0) return false;
	if (press.pointerType === 'mouse') return press.width === 1 && press.height === 1 && press.buttons === 0;
	return press.pointerType === 'touch' && press.width < 1 && press.height < 1;
}

export function brnMenuNextFocusable(
	focusable: readonly boolean[],
	current: number,
	move: BrnMenuMove,
	loop: boolean,
): number {
	const count = focusable.length;
	const step = STEP_AFTER[move];
	let index = brnNextIndex(count, current, move, loop);
	for (let tried = 0; index !== -1 && !focusable[index] && tried < count; tried++) {
		const next = brnNextIndex(count, index, step, loop);
		if (next === index) return current;
		index = next;
	}
	return index !== -1 && focusable[index] ? index : current;
}

export function brnMenuEntryIndex(reachable: readonly boolean[], edge: 'first' | 'last'): number {
	return edge === 'first' ? reachable.indexOf(true) : reachable.lastIndexOf(true);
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

export function brnMenuCloses(key: string, orientation: BrnMenuOrientation, rtl: boolean): boolean {
	return key === submenuKeys(orientation, rtl).close;
}

function inlineKeys(rtl: boolean): { next: string; previous: string } {
	return rtl ? { next: 'ArrowLeft', previous: 'ArrowRight' } : { next: 'ArrowRight', previous: 'ArrowLeft' };
}

function moveKeys(orientation: BrnMenuOrientation, rtl: boolean): { next: string; previous: string } {
	return orientation === 'vertical' ? { next: 'ArrowDown', previous: 'ArrowUp' } : inlineKeys(rtl);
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
	if (context.parentOrientation !== null && brnMenuCloses(key, context.orientation, context.rtl)) {
		return 'close-submenu';
	}
	return null;
}

export function brnMenuMoveAfterClose(key: string, parent: BrnMenuOrientation, rtl: boolean): BrnMenuMove | null {
	const move = moveKeys(parent, rtl);
	if (key === move.next) return 'next';
	return key === move.previous ? 'previous' : null;
}

export function brnMenuClosesFrom(
	key: string,
	submenu: BrnMenuOrientation,
	parent: BrnMenuOrientation,
	rtl: boolean,
): boolean {
	return brnMenuCloses(key, submenu, rtl) && brnMenuMoveAfterClose(key, parent, rtl) === null;
}

export interface BrnSubmenuTriggerKeyContext extends BrnMenuKeyContext {
	readonly closesFilteredSubmenu: BrnMenuOrientation | null;
}

export function brnSubmenuTriggerKey(key: string, context: BrnSubmenuTriggerKeyContext): 'close' | 'open' | null {
	const filtered = context.closesFilteredSubmenu;
	if (filtered !== null && brnMenuClosesFrom(key, filtered, context.orientation, context.rtl)) return 'close';
	return brnMenuKeyAction(key, true, context) === 'open-submenu' ? 'open' : null;
}

export function brnMenuRelayedKey(
	key: string,
	modifiers: readonly BrnModifierKey[],
): 'to-input' | 'typed-there' | 'nowhere' | null {
	if (key === 'ArrowUp' || key === 'ArrowDown') return 'to-input';
	if (key === 'ArrowLeft' || key === 'ArrowRight') return 'nowhere';
	const types = key.length === 1 && key !== ' ' && modifiers.every((modifier) => modifier === 'Shift');
	return types ? 'typed-there' : null;
}

export function brnMenuTriggerOpenEdge(key: string, context: BrnMenuTriggerKeyContext): BrnMenuEdge | null {
	switch (context.side) {
		case 'top':
		case 'bottom': {
			const keys = moveKeys(context.orientation, context.rtl);
			if (key === keys.next) return 'first';
			return key === keys.previous ? 'last' : null;
		}
		case 'right': {
			return key === inlineKeys(context.rtl).next ? 'first' : null;
		}
		case 'left': {
			return key === inlineKeys(context.rtl).previous ? 'first' : null;
		}
	}
}

export { brnNextIndex as brnMenuNextIndex } from '@spartan-ng/brain/core/pure';
