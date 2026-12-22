import type { BrnActivationDirection, BrnOrientation } from '@spartan-ng/brain/core';
import { type BrnPxPoint, brnPx, brnSwipeDisplacement } from '@spartan-ng/brain/core/pure';

export const BRN_TOAST_SWIPE_THRESHOLD = 40;
export const BRN_TOAST_MIN_DRAG = 1;

export function brnToastPoint(x: number, y: number): BrnPxPoint {
	return { x: brnPx(x), y: brnPx(y) };
}

export function brnToastDamped(dx: number, dy: number, directions: readonly BrnActivationDirection[]): BrnPxPoint {
	const damp = (delta: number, negative: BrnActivationDirection, positive: BrnActivationDirection) =>
		(delta < 0 && !directions.includes(negative)) || (delta > 0 && !directions.includes(positive))
			? Math.sign(delta) * Math.abs(delta) ** 0.5
			: delta;
	return brnToastPoint(damp(dx, 'left', 'right'), damp(dy, 'up', 'down'));
}

export function brnToastDismissDirection(
	directions: readonly BrnActivationDirection[],
	dx: number,
	dy: number,
): BrnActivationDirection | null {
	return directions.find((direction) => brnSwipeDisplacement(direction, dx, dy) > BRN_TOAST_SWIPE_THRESHOLD) ?? null;
}

export function brnToastCandidate(
	locked: BrnOrientation | null,
	dx: number,
	dy: number,
): BrnActivationDirection | null {
	const vertical = dy > 0 ? 'down' : 'up';
	const horizontal = dx > 0 ? 'right' : 'left';
	if (locked === 'vertical') return dy === 0 ? null : vertical;
	if (locked === 'horizontal') return dx === 0 ? null : horizontal;
	return Math.abs(dx) >= Math.abs(dy) ? horizontal : vertical;
}
