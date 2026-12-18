import type { BrnOrientation, BrnSequenceMove } from '@spartan-ng/brain/core';
import type { BrnFilterCaret, BrnFilterKeyAction, BrnFilterKeyPress } from './brn-filter-model';

export interface BrnFilterKeyContext {
	readonly orientation: BrnOrientation;
	readonly rtl: boolean;
	readonly hasActiveItem: boolean;
	readonly activeItemOpensSubmenu: boolean;
	readonly hasValue: boolean;
	readonly caret: BrnFilterCaret;
}

export function brnFilterIsArrowKey(key: string): boolean {
	return key.startsWith('Arrow');
}

export function brnFilterIsBoundaryKey(key: string): boolean {
	return key === 'Home' || key === 'End';
}

export function brnFilterIsMainAxisKey(key: string, orientation: BrnOrientation): boolean {
	switch (orientation) {
		case 'vertical': {
			return key === 'ArrowUp' || key === 'ArrowDown';
		}
		case 'horizontal': {
			return key === 'ArrowLeft' || key === 'ArrowRight';
		}
	}
}

export function brnFilterIsMainAxisToEndKey(key: string, orientation: BrnOrientation, rtl: boolean): boolean {
	switch (orientation) {
		case 'vertical': {
			return key === 'ArrowDown';
		}
		case 'horizontal': {
			return key === (rtl ? 'ArrowLeft' : 'ArrowRight');
		}
	}
}

export function brnFilterIsCrossAxisOpenKey(key: string, orientation: BrnOrientation, rtl: boolean): boolean {
	switch (orientation) {
		case 'vertical': {
			return key === (rtl ? 'ArrowLeft' : 'ArrowRight');
		}
		case 'horizontal': {
			return key === 'ArrowDown';
		}
	}
}

export function brnFilterIsTypingKey(press: BrnFilterKeyPress): boolean {
	return press.key.length === 1 && press.key !== ' ' && !press.ctrl && !press.meta && !press.alt;
}

function crossAxisAction(press: BrnFilterKeyPress, context: BrnFilterKeyContext): BrnFilterKeyAction {
	const { orientation, rtl, hasActiveItem, activeItemOpensSubmenu, hasValue, caret } = context;
	switch (caret.kind) {
		case 'known': {
			if (orientation === 'vertical') {
				const atBoundary = brnFilterIsCrossAxisOpenKey(press.key, orientation, rtl) ? caret.atEnd : caret.atStart;
				if (hasValue && !atBoundary) return 'edit';
				return activeItemOpensSubmenu ? 'submenu' : 'navigate';
			}
			break;
		}
		case 'unknown': {
			break;
		}
	}
	if (activeItemOpensSubmenu) return 'submenu';
	if (orientation === 'horizontal' && !hasActiveItem) return 'enter-list';
	return hasValue ? 'edit' : 'navigate';
}

export function brnFilterKeyAction(press: BrnFilterKeyPress, context: BrnFilterKeyContext): BrnFilterKeyAction {
	const { orientation, hasActiveItem, hasValue } = context;
	const { key } = press;
	if (press.composing) return 'ignore';
	if (key === 'Tab') return press.shift ? 'close' : 'ignore';
	if (key === 'Enter') return hasActiveItem ? 'activate' : 'block';

	const arrow = brnFilterIsArrowKey(key);
	const boundary = brnFilterIsBoundaryKey(key);

	if (press.shift || press.ctrl || press.alt || press.meta) {
		return arrow || boundary || key.length === 1 ? 'edit' : 'navigate';
	}
	if (key === ' ' && !hasValue) return hasActiveItem ? 'activate' : 'block';
	if (key.length === 1) return 'edit';
	if (boundary) return hasActiveItem && !hasValue ? 'navigate' : 'edit';
	if (!arrow) return 'navigate';
	if (brnFilterIsMainAxisKey(key, orientation)) {
		return orientation === 'horizontal' && !hasActiveItem && hasValue ? 'edit' : 'navigate';
	}
	return crossAxisAction(press, context);
}

export function brnFilterKeyMove(key: string, orientation: BrnOrientation, rtl: boolean): BrnSequenceMove | null {
	if (key === 'Home') return 'first';
	if (key === 'End') return 'last';
	if (!brnFilterIsMainAxisKey(key, orientation)) return null;
	return brnFilterIsMainAxisToEndKey(key, orientation, rtl) ? 'next' : 'previous';
}
