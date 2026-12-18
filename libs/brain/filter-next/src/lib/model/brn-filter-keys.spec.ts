import { describe, expect, it } from 'vitest';
import { brnFilterIsTypingKey, brnFilterKeyAction, brnFilterKeyMove } from './brn-filter-keys';
import type { BrnFilterCaret, BrnFilterKeyAction, BrnFilterKeyPress } from './brn-filter-model';

function key(value: string, init: Partial<BrnFilterKeyPress> = {}): BrnFilterKeyPress {
	return {
		key: value,
		shift: false,
		ctrl: false,
		alt: false,
		meta: false,
		composing: false,
		caret: { kind: 'unknown' },
		...init,
	};
}

function caretOf(atStart: boolean, atEnd: boolean): BrnFilterCaret {
	return { kind: 'known', atStart, atEnd };
}

type Case = [string, BrnFilterKeyPress, boolean, boolean, BrnFilterKeyAction, boolean?];

describe('brnFilterKeyAction', () => {
	it.each<Case>([
		['IME composition', key('Enter', { composing: true }), true, true, 'ignore'],
		['Tab', key('Tab'), true, false, 'ignore'],
		['Shift+Tab', key('Tab', { shift: true }), false, false, 'close'],
		['Enter on a highlight', key('Enter'), true, false, 'activate'],
		['Enter without a highlight', key('Enter'), false, true, 'block'],
		['a character', key('a'), true, false, 'edit'],
		['Space on a highlight in an empty input', key(' '), true, false, 'activate'],
		['Space without a highlight in an empty input', key(' '), false, false, 'block'],
		['Space on a highlight in a non-empty input', key(' '), true, true, 'edit'],
		['Shift+Space in an empty input', key(' ', { shift: true }), true, false, 'edit'],
		['Shift+ArrowDown', key('ArrowDown', { shift: true }), true, true, 'edit'],
		['Ctrl+ArrowLeft', key('ArrowLeft', { ctrl: true }), true, true, 'edit'],
		['Shift+Escape', key('Escape', { shift: true }), true, true, 'navigate'],
		['ArrowDown', key('ArrowDown'), false, true, 'navigate'],
		['Home without a highlight', key('Home'), false, false, 'edit'],
		['Home on a highlight in an empty input', key('Home'), true, false, 'navigate'],
		['Home on a highlight in a non-empty input', key('Home'), true, true, 'edit'],
		['ArrowRight on a submenu trigger', key('ArrowRight'), true, false, 'submenu', true],
		['ArrowLeft on a submenu trigger', key('ArrowLeft'), true, false, 'submenu', true],
		['ArrowRight on an item in a non-empty input', key('ArrowRight'), true, true, 'edit'],
		['ArrowLeft on an item in an empty input', key('ArrowLeft'), true, false, 'navigate'],
		['ArrowLeft in a non-empty input', key('ArrowLeft'), false, true, 'edit'],
		['ArrowLeft in an empty input', key('ArrowLeft'), false, false, 'navigate'],
		['Escape', key('Escape'), true, true, 'navigate'],
	])('vertical: %s [menu-778]', (_, press, hasActiveItem, hasValue, expected, activeItemOpensSubmenu = false) => {
		expect(
			brnFilterKeyAction(press, {
				orientation: 'vertical',
				rtl: false,
				hasActiveItem,
				activeItemOpensSubmenu,
				hasValue,
				caret: caretOf(!hasValue, !hasValue),
			}),
		).toBe(expected);
	});

	it.each<{
		key: string;
		rtl: boolean;
		caret: 'start' | 'middle' | 'end';
		submenu: boolean;
		expected: BrnFilterKeyAction;
	}>([
		{ rtl: false, key: 'ArrowRight', caret: 'end', submenu: true, expected: 'submenu' },
		{ rtl: false, key: 'ArrowRight', caret: 'middle', submenu: true, expected: 'edit' },
		{ rtl: false, key: 'ArrowRight', caret: 'start', submenu: true, expected: 'edit' },
		{ rtl: false, key: 'ArrowRight', caret: 'end', submenu: false, expected: 'navigate' },
		{ rtl: false, key: 'ArrowLeft', caret: 'start', submenu: false, expected: 'navigate' },
		{ rtl: false, key: 'ArrowLeft', caret: 'start', submenu: true, expected: 'submenu' },
		{ rtl: false, key: 'ArrowLeft', caret: 'middle', submenu: false, expected: 'edit' },
		{ rtl: false, key: 'ArrowLeft', caret: 'end', submenu: false, expected: 'edit' },
		{ rtl: true, key: 'ArrowLeft', caret: 'end', submenu: true, expected: 'submenu' },
		{ rtl: true, key: 'ArrowLeft', caret: 'middle', submenu: true, expected: 'edit' },
		{ rtl: true, key: 'ArrowLeft', caret: 'start', submenu: true, expected: 'edit' },
		{ rtl: true, key: 'ArrowLeft', caret: 'end', submenu: false, expected: 'navigate' },
		{ rtl: true, key: 'ArrowRight', caret: 'start', submenu: false, expected: 'navigate' },
		{ rtl: true, key: 'ArrowRight', caret: 'start', submenu: true, expected: 'submenu' },
		{ rtl: true, key: 'ArrowRight', caret: 'middle', submenu: false, expected: 'edit' },
		{ rtl: true, key: 'ArrowRight', caret: 'end', submenu: false, expected: 'edit' },
	])(
		'vertical with a query (RTL: $rtl): $key with the caret at the $caret (submenu trigger: $submenu) [menu-779]',
		({ key: value, rtl, caret, submenu, expected }) => {
			expect(
				brnFilterKeyAction(key(value), {
					orientation: 'vertical',
					rtl,
					hasActiveItem: true,
					activeItemOpensSubmenu: submenu,
					hasValue: true,
					caret: caretOf(caret === 'start', caret === 'end'),
				}),
			).toBe(expected);
		},
	);

	it.each<Case>([
		['ArrowDown without a highlight', key('ArrowDown'), false, true, 'enter-list'],
		['ArrowUp without a highlight', key('ArrowUp'), false, false, 'enter-list'],
		['ArrowDown on a submenu trigger', key('ArrowDown'), true, true, 'submenu', true],
		['ArrowDown on an item in a non-empty input', key('ArrowDown'), true, true, 'edit'],
		['ArrowRight in a non-empty input', key('ArrowRight'), false, true, 'edit'],
		['ArrowRight in an empty input', key('ArrowRight'), false, false, 'navigate'],
		['ArrowRight on a highlight', key('ArrowRight'), true, true, 'navigate'],
	])('horizontal: %s [menu-780]', (_, press, hasActiveItem, hasValue, expected, activeItemOpensSubmenu = false) => {
		expect(
			brnFilterKeyAction(press, {
				orientation: 'horizontal',
				rtl: false,
				hasActiveItem,
				activeItemOpensSubmenu,
				hasValue,
				caret: caretOf(!hasValue, !hasValue),
			}),
		).toBe(expected);
	});

	it.each<Case>([
		['ArrowLeft in a non-empty input', key('ArrowLeft'), true, true, 'edit'],
		['ArrowRight in a non-empty input', key('ArrowRight'), false, true, 'edit'],
		['ArrowLeft in an empty input', key('ArrowLeft'), true, false, 'navigate'],
		['ArrowRight in an empty input', key('ArrowRight'), false, false, 'navigate'],
		['ArrowDown without a highlight', key('ArrowDown'), false, true, 'navigate'],
		['Home in a non-empty input', key('Home'), true, true, 'edit'],
		['End on a highlight in an empty input', key('End'), true, false, 'navigate'],
	])('vertical without caret info (select): %s [menu-781]', (_, press, hasActiveItem, hasValue, expected) => {
		expect(
			brnFilterKeyAction(press, {
				orientation: 'vertical',
				rtl: false,
				hasActiveItem,
				activeItemOpensSubmenu: false,
				hasValue,
				caret: { kind: 'unknown' },
			}),
		).toBe(expected);
	});
});

describe('brnFilterKeyMove', () => {
	it.each([
		['ArrowDown', 'vertical', false, 'next'],
		['ArrowUp', 'vertical', false, 'previous'],
		['ArrowRight', 'vertical', false, null],
		['ArrowRight', 'horizontal', false, 'next'],
		['ArrowRight', 'horizontal', true, 'previous'],
		['ArrowLeft', 'horizontal', true, 'next'],
		['Home', 'vertical', false, 'first'],
		['End', 'horizontal', true, 'last'],
		['Escape', 'vertical', false, null],
	] as const)('maps %s in a %s list (RTL: %s) to %s', (value, orientation, rtl, expected) => {
		expect(brnFilterKeyMove(value, orientation, rtl)).toBe(expected);
	});
});

describe('brnFilterIsTypingKey', () => {
	it('is a single character that is not Space and has no Ctrl, Meta or Alt', () => {
		expect(brnFilterIsTypingKey(key('a'))).toBe(true);
		expect(brnFilterIsTypingKey(key('A', { shift: true }))).toBe(true);
		expect(brnFilterIsTypingKey(key(' '))).toBe(false);
		expect(brnFilterIsTypingKey(key('a', { ctrl: true }))).toBe(false);
		expect(brnFilterIsTypingKey(key('a', { meta: true }))).toBe(false);
		expect(brnFilterIsTypingKey(key('a', { alt: true }))).toBe(false);
		expect(brnFilterIsTypingKey(key('Enter'))).toBe(false);
	});
});
