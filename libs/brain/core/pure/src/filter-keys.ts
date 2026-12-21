import type { BrnFilterKeyAction, BrnFilterKeyPress } from './filter-types';
import type { BrnOrientation } from './orientation';
import type { BrnSequenceMove } from './sequence-move';
import type { BrnTextCaret } from './text-caret';

export interface BrnFilterKeyContext {
	readonly orientation: BrnOrientation;
	readonly rtl: boolean;
	readonly hasActiveItem: boolean;
	readonly activeItemOpensSubmenu: boolean;
	readonly hasValue: boolean;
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

function caretAt(caret: Extract<BrnTextCaret, { readonly kind: 'field' }>, open: boolean): boolean {
	if (caret.start === null || caret.start !== caret.end) return false;
	return open ? caret.end === caret.length : caret.start === 0;
}

function crossAxisAction(press: BrnFilterKeyPress, context: BrnFilterKeyContext): BrnFilterKeyAction {
	const { orientation, rtl, hasActiveItem, activeItemOpensSubmenu, hasValue } = context;
	const { caret } = press;
	switch (caret.kind) {
		case 'field': {
			if (orientation === 'vertical') {
				const atBoundary = caretAt(caret, brnFilterIsCrossAxisOpenKey(press.key, orientation, rtl));
				if (hasValue && !atBoundary) return 'edit';
				return activeItemOpensSubmenu ? 'submenu' : 'navigate';
			}
			break;
		}
		case 'none': {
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
	if (key === 'Tab') return press.modifiers.includes('Shift') ? 'close' : 'ignore';
	if (key === 'Enter') return hasActiveItem ? 'activate' : 'block';

	const arrow = brnFilterIsArrowKey(key);
	const boundary = brnFilterIsBoundaryKey(key);

	if (press.modifiers.length > 0) {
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
