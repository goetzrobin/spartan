import { describe, expect, test } from 'vitest';
import { BRN_NO_CURSOR_LIMIT, type BrnCursorGroup, type BrnCursorLimit, brnCursorStyle } from './brn-resizable-cursor';
import type { BrnSeparatorState as BrnCursorState } from './brn-resizable-model';

describe('getCursorStyle', () => {
	const horizontal: BrnCursorGroup = { orientation: 'horizontal', disableCursor: false };
	const vertical: BrnCursorGroup = { orientation: 'vertical', disableCursor: false };
	const disabled: BrnCursorGroup = { orientation: 'horizontal', disableCursor: true };

	describe('advanced cursor style support', () => {
		const cursor = (
			state: BrnCursorState,
			groups: readonly BrnCursorGroup[],
			limit: BrnCursorLimit = BRN_NO_CURSOR_LIMIT,
		) => brnCursorStyle({ state, groups, limit, advanced: true });

		test('state inactive should return null [rrp-98]', () => {
			expect(cursor('inactive', [horizontal, vertical])).toBeNull();
		});

		test('state hover: horizontal [rrp-99]', () => {
			expect(cursor('hover', [horizontal])).toBe('ew-resize');
		});

		test('state hover: vertical [rrp-100]', () => {
			expect(cursor('hover', [vertical])).toBe('ns-resize');
		});

		test('state hover: horizontal and vertical [rrp-101]', () => {
			expect(cursor('hover', [horizontal, vertical])).toBe('move');
		});

		test('state hover: cursor flags should be ignored [rrp-102]', () => {
			expect(cursor('hover', [horizontal], { horizontal: 'max', vertical: 'none' })).toBe('ew-resize');
		});

		test('state hover: disabled groups [rrp-103]', () => {
			expect(cursor('hover', [disabled])).toBeNull();
		});

		test('state active: horizontal [rrp-104]', () => {
			expect(cursor('active', [horizontal])).toBe('ew-resize');
		});

		test('state active: vertical [rrp-105]', () => {
			expect(cursor('active', [vertical])).toBe('ns-resize');
		});

		test('state active: horizontal and vertical [rrp-106]', () => {
			expect(cursor('active', [horizontal, vertical])).toBe('move');
		});

		test.each<[BrnCursorLimit, string]>([
			[{ horizontal: 'min', vertical: 'none' }, 'e-resize'],
			[{ horizontal: 'min', vertical: 'min' }, 'se-resize'],
			[{ horizontal: 'min', vertical: 'max' }, 'ne-resize'],
			[{ horizontal: 'max', vertical: 'none' }, 'w-resize'],
			[{ horizontal: 'max', vertical: 'min' }, 'sw-resize'],
			[{ horizontal: 'max', vertical: 'max' }, 'nw-resize'],
			[{ horizontal: 'none', vertical: 'min' }, 's-resize'],
			[{ horizontal: 'none', vertical: 'max' }, 'n-resize'],
		])('state active: cursor limit %o -> %s [rrp-107]', (limit, expected) => {
			expect(cursor('active', [horizontal], limit)).toBe(expected);
		});

		test('state active: disabled groups [rrp-108]', () => {
			expect(cursor('active', [disabled])).toBeNull();
		});
	});

	describe('basic cursor style support', () => {
		const cursor = (
			state: BrnCursorState,
			groups: readonly BrnCursorGroup[],
			limit: BrnCursorLimit = BRN_NO_CURSOR_LIMIT,
		) => brnCursorStyle({ state, groups, limit, advanced: false });

		test('state inactive should return null [rrp-109]', () => {
			expect(cursor('inactive', [horizontal, vertical])).toBeNull();
		});

		test('state hover: horizontal [rrp-110]', () => {
			expect(cursor('hover', [horizontal])).toBe('col-resize');
		});

		test('state hover: vertical [rrp-111]', () => {
			expect(cursor('hover', [vertical])).toBe('row-resize');
		});

		test('state hover: horizontal and vertical [rrp-112]', () => {
			expect(cursor('hover', [horizontal, vertical])).toBe('grab');
		});

		test('state hover: cursor flags should be ignored [rrp-113]', () => {
			expect(cursor('hover', [horizontal], { horizontal: 'max', vertical: 'none' })).toBe('col-resize');
		});

		test('state hover: disabled groups [rrp-114]', () => {
			expect(cursor('hover', [disabled])).toBeNull();
		});

		test('state active: horizontal [rrp-115]', () => {
			expect(cursor('active', [horizontal])).toBe('col-resize');
		});

		test('state active: vertical [rrp-116]', () => {
			expect(cursor('active', [vertical])).toBe('row-resize');
		});

		test('state active: horizontal and vertical [rrp-117]', () => {
			expect(cursor('active', [horizontal, vertical])).toBe('grab');
		});

		test.each<[BrnCursorLimit, string]>([
			[{ horizontal: 'min', vertical: 'none' }, 'col-resize'],
			[{ horizontal: 'min', vertical: 'min' }, 'col-resize'],
			[{ horizontal: 'min', vertical: 'max' }, 'col-resize'],
			[{ horizontal: 'max', vertical: 'none' }, 'col-resize'],
			[{ horizontal: 'max', vertical: 'min' }, 'col-resize'],
			[{ horizontal: 'max', vertical: 'max' }, 'col-resize'],
			[{ horizontal: 'none', vertical: 'min' }, 'col-resize'],
			[{ horizontal: 'none', vertical: 'max' }, 'col-resize'],
		])('state active: cursor limit %o -> %s [rrp-118]', (limit, expected) => {
			expect(cursor('active', [horizontal], limit)).toBe(expected);
		});

		test('state active: disabled groups [rrp-119]', () => {
			expect(cursor('active', [disabled])).toBeNull();
		});
	});
});
