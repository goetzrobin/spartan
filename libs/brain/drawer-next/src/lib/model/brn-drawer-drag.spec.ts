import { type BrnActivationDirection, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { brnDrawerDragOffset, brnDrawerTakesDrag } from './brn-drawer-gesture';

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

	it.each<readonly [...Row, boolean]>([
		['down', false, 0, 0, false],
		['up', false, 0, 0, false],
		['right', false, 0, 0, false],
		['left', false, 0, 0, true],
		['down', false, 5, 6, true],
		['down', false, 6, 6, false],
		['down', false, 5, -6, false],
		['down', true, 5, -6, true],
		['down', true, 7, 6, false],
		['up', false, 5, -6, true],
		['up', false, 5, 6, false],
		['right', false, 6, 6, true],
		['right', true, -6, 5, false],
		['left', false, -6, 5, true],
		['left', false, -5, 6, false],
	])('%s, snap points %s: a drag of %i, %i belongs to the drawer: %s', (direction, snaps, x, y, taken) => {
		expect(brnDrawerTakesDrag(direction, snaps, moved(x, y))).toBe(taken);
	});
});
