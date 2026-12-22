import { type BrnActivationDirection, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnDrawerDragOffset, brnDrawerDragToward } from './brn-drawer-gesture';

type Row = readonly [BrnActivationDirection, boolean, number, number];

const moved = (x: number, y: number) => ({ x: brnPx(x), y: brnPx(y) });

describe('BrnDrawer drag, from Base UI useSwipeDismiss.ts', () => {
	it.each<readonly [...Row, number, number]>([
		['down', false, 9, 16, 0, 16],
		['down', false, 9, -16, 0, -4],
		['down', true, 9, -16, 0, -16],
		['up', false, 9, -16, 0, -16],
		['up', false, 9, 16, 0, 4],
		['up', true, 9, 16, 0, 16],
		['right', false, 16, 9, 16, 0],
		['right', true, -16, 9, -4, 0],
		['left', false, -16, 9, -16, 0],
		['left', true, 16, 9, 4, 0],
	])('%s, snap points %s: a drag of %i, %i moves the popup by %i, %i', (direction, snaps, x, y, movedX, movedY) => {
		const offset = brnDrawerDragOffset(direction, snaps, moved(x, y));
		expect([offset.x, offset.y]).toEqual([movedX, movedY]);
	});

	it.each<readonly [...Row, BrnActivationDirection | null]>([
		['down', false, 0, 0, null],
		['up', false, 0, 0, null],
		['right', false, 0, 0, null],
		['left', false, 0, 0, 'left'],
		['down', false, 5, 6, 'down'],
		['down', false, 6, 6, null],
		['down', false, 5, -6, null],
		['down', true, 5, -6, 'up'],
		['down', true, 7, 6, null],
		['up', false, 5, -6, 'up'],
		['up', false, 5, 6, null],
		['right', false, 6, 6, 'right'],
		['right', true, -6, 5, null],
		['left', false, -6, 5, 'left'],
		['left', false, -5, 6, null],
	])('%s, snap points %s: a drag of %i, %i is taken toward: %s', (direction, snaps, x, y, toward) => {
		expect(brnDrawerDragToward(direction, snaps, moved(x, y))).toBe(toward);
	});
});
