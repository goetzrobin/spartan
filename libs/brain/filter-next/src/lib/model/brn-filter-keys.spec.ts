import type { BrnTextCaret } from '@spartan-ng/brain/core';
import { describe, expect, it } from 'vitest';
import { brnFilterKeyAction, brnFilterKeyMove } from './brn-filter-keys';
import type { BrnFilterKeyAction, BrnFilterKeyPress } from './brn-filter-model';

function key(
	value: string,
	init: Partial<BrnFilterKeyPress> = {},
	caret: BrnTextCaret = { kind: 'none' },
): BrnFilterKeyPress {
	return {
		key: value,
		modifiers: [],
		composing: false,
		caret,
		...init,
	};
}

function caretOf(atStart: boolean, atEnd: boolean): BrnTextCaret {
	const length = atStart && atEnd ? 0 : 2;
	const offset = atStart ? 0 : atEnd ? 2 : 1;
	return { kind: 'field', start: offset, end: offset, length };
}

type Case = [string, BrnFilterKeyPress, boolean, boolean, BrnFilterKeyAction, boolean?];

describe('brnFilterKeyAction', () => {
	it.each<Case>([
		['IME composition', key('Enter', { composing: true }), true, true, 'ignore'],
		['Tab', key('Tab'), true, false, 'ignore'],
		['Shift+Tab', key('Tab', { modifiers: ['Shift'] }), false, false, 'close'],
		['Enter on a highlight', key('Enter'), true, false, 'activate'],
		['Enter without a highlight', key('Enter'), false, true, 'block'],
		['a character', key('a'), true, false, 'edit'],
		['Space on a highlight in an empty input', key(' '), true, false, 'activate'],
		['Space without a highlight in an empty input', key(' '), false, false, 'block'],
		['Space on a highlight in a non-empty input', key(' '), true, true, 'edit'],
		['Shift+Space in an empty input', key(' ', { modifiers: ['Shift'] }), true, false, 'edit'],
		['Shift+ArrowDown', key('ArrowDown', { modifiers: ['Shift'] }), true, true, 'edit'],
		['Ctrl+ArrowLeft', key('ArrowLeft', { modifiers: ['Control'] }), true, true, 'edit'],
		['Shift+Escape', key('Escape', { modifiers: ['Shift'] }), true, true, 'navigate'],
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
			brnFilterKeyAction(
				{ ...press, caret: caretOf(!hasValue, !hasValue) },
				{ orientation: 'vertical', rtl: false, hasActiveItem, activeItemOpensSubmenu, hasValue },
			),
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
				brnFilterKeyAction(key(value, {}, caretOf(caret === 'start', caret === 'end')), {
					orientation: 'vertical',
					rtl,
					hasActiveItem: true,
					activeItemOpensSubmenu: submenu,
					hasValue: true,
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
			brnFilterKeyAction(
				{ ...press, caret: caretOf(!hasValue, !hasValue) },
				{ orientation: 'horizontal', rtl: false, hasActiveItem, activeItemOpensSubmenu, hasValue },
			),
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

describe('the caret of the input', () => {
	const onItem = {
		orientation: 'vertical',
		rtl: false,
		hasActiveItem: true,
		activeItemOpensSubmenu: true,
		hasValue: true,
	} as const;

	it('keeps a cross-axis arrow for the text while text is selected or the field reports no caret', () => {
		expect(brnFilterKeyAction(key('ArrowRight', {}, { kind: 'field', start: 0, end: 2, length: 2 }), onItem)).toBe(
			'edit',
		);
		expect(brnFilterKeyAction(key('ArrowLeft', {}, { kind: 'field', start: 0, end: 2, length: 2 }), onItem)).toBe(
			'edit',
		);
		expect(
			brnFilterKeyAction(key('ArrowRight', {}, { kind: 'field', start: null, end: null, length: 2 }), onItem),
		).toBe('edit');
	});

	it('hands the arrow to the submenu trigger at the boundary it points to', () => {
		expect(brnFilterKeyAction(key('ArrowRight', {}, { kind: 'field', start: 2, end: 2, length: 2 }), onItem)).toBe(
			'submenu',
		);
		expect(brnFilterKeyAction(key('ArrowLeft', {}, { kind: 'field', start: 0, end: 0, length: 2 }), onItem)).toBe(
			'submenu',
		);
	});
});
