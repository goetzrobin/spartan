import { describe, expect, it } from 'vitest';
import { brnDrawerSwipeProgress, brnDrawerSwiping } from './brn-drawer-derived';
import { nextBrnDrawerState } from './brn-drawer-steps';
import { columns, plain, type Row, rows, snapping } from './brn-drawer-transition-table.test';

describe('BrnDrawer press', () => {
	it('keeps a cross-axis press unattributed with snap points and rests it without them', () => {
		const crossAxis = columns['swipe-moved/cross-axis'];
		const snapped = nextBrnDrawerState(rows.pressed(snapping), crossAxis, snapping);
		const unsnapped = nextBrnDrawerState(rows.pressed(plain), crossAxis, plain);
		expect([snapped.state.kind, unsnapped.state.kind, unsnapped.commands]).toEqual([
			'pressed',
			'resting',
			[{ type: 'release-pointer', pointerId: 1 }],
		]);
	});

	it('swipes from the press on, as Base UI sets data-swiping on press, with no progress before attribution', () => {
		const swiping = (Object.keys(rows) as Row[]).map((row) => [row, brnDrawerSwiping(rows[row](plain))]);
		expect(Object.fromEntries(swiping)).toEqual({
			resting: false,
			pressed: true,
			swiping: true,
			dismissing: false,
			'awaiting-close': false,
			dismissed: false,
			destroyed: false,
		});
		const pressedFar = nextBrnDrawerState(rows.pressed(snapping), columns['swipe-moved/cross-axis'], snapping);
		expect(brnDrawerSwipeProgress(pressedFar.state, snapping)).toBe(0);
	});
});
