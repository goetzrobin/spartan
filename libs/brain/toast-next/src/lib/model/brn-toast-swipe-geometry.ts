import type { BrnActivationDirection, BrnPx } from '@spartan-ng/brain/core';
import { brnToastPx } from './brn-toast-units';

export interface BrnToastPoint {
	readonly x: BrnPx;
	readonly y: BrnPx;
}

export type BrnToastSwipeAxis = 'horizontal' | 'vertical';

export const BRN_TOAST_SWIPE_THRESHOLD = 40;
export const BRN_TOAST_MIN_DRAG = 1;
export const BRN_TOAST_REVERSE_CANCEL = 10;

export function brnToastPoint(x: number, y: number): BrnToastPoint {
	return { x: brnToastPx(x), y: brnToastPx(y) };
}

export function brnToastDisplacement(direction: BrnActivationDirection, dx: number, dy: number): number {
	switch (direction) {
		case 'up': {
			return -dy;
		}
		case 'down': {
			return dy;
		}
		case 'left': {
			return -dx;
		}
		case 'right': {
			return dx;
		}
	}
}

export function brnToastDamped(dx: number, dy: number, directions: readonly BrnActivationDirection[]): BrnToastPoint {
	const damp = (delta: number, negative: BrnActivationDirection, positive: BrnActivationDirection) =>
		(delta < 0 && !directions.includes(negative)) || (delta > 0 && !directions.includes(positive))
			? Math.sign(delta) * Math.abs(delta) ** 0.5
			: delta;
	return brnToastPoint(damp(dx, 'left', 'right'), damp(dy, 'up', 'down'));
}

export function brnToastCancelBaseline(
	baseline: BrnToastPoint,
	position: BrnToastPoint,
	movement: BrnToastPoint,
): BrnToastPoint {
	const clamp = (pos: number, base: number, move: number) =>
		(move < 0 && pos > base) || (move > 0 && pos < base) ? pos : base;
	return brnToastPoint(clamp(position.x, baseline.x, movement.x), clamp(position.y, baseline.y, movement.y));
}

export function brnToastCancelsReverse(
	directions: readonly BrnActivationDirection[],
	maxDisplacement: number,
	currentDisplacement: number,
): boolean {
	return (
		!(directions.includes('left') && directions.includes('right')) &&
		!(directions.includes('up') && directions.includes('down')) &&
		maxDisplacement - currentDisplacement >= BRN_TOAST_REVERSE_CANCEL
	);
}

export function brnToastDismissDirection(
	directions: readonly BrnActivationDirection[],
	dx: number,
	dy: number,
): BrnActivationDirection | null {
	return directions.find((direction) => brnToastDisplacement(direction, dx, dy) > BRN_TOAST_SWIPE_THRESHOLD) ?? null;
}

export function brnToastCandidate(
	locked: BrnToastSwipeAxis | null,
	dx: number,
	dy: number,
): BrnActivationDirection | null {
	const vertical = dy > 0 ? 'down' : 'up';
	const horizontal = dx > 0 ? 'right' : 'left';
	if (locked === 'vertical') return dy === 0 ? null : vertical;
	if (locked === 'horizontal') return dx === 0 ? null : horizontal;
	return Math.abs(dx) >= Math.abs(dy) ? horizontal : vertical;
}
