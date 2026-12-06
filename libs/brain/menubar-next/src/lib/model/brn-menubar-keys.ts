import type { BrnMenuMove, BrnMenuOrientation } from '@spartan-ng/brain/menu-next';

export type BrnMenubarTriggerAction = BrnMenuMove | 'open-first' | 'open-last';

export type BrnMenubarMenuAction = 'next' | 'previous' | 'close';

export interface BrnMenubarKeyContext {
	readonly orientation: BrnMenuOrientation;
	readonly rtl: boolean;
}

function inlineKeys(rtl: boolean): { forward: string; backward: string } {
	return rtl ? { forward: 'ArrowLeft', backward: 'ArrowRight' } : { forward: 'ArrowRight', backward: 'ArrowLeft' };
}

export function brnMenubarTriggerAction(key: string, context: BrnMenubarKeyContext): BrnMenubarTriggerAction | null {
	if (key === 'Home') return 'first';
	if (key === 'End') return 'last';
	const inline = inlineKeys(context.rtl);
	if (context.orientation === 'horizontal') {
		if (key === inline.forward) return 'next';
		if (key === inline.backward) return 'previous';
		if (key === 'ArrowDown') return 'open-first';
		return key === 'ArrowUp' ? 'open-last' : null;
	}
	if (key === 'ArrowDown') return 'next';
	if (key === 'ArrowUp') return 'previous';
	return key === inline.forward ? 'open-first' : null;
}

export function brnMenubarMenuAction(key: string, context: BrnMenubarKeyContext): BrnMenubarMenuAction | null {
	const inline = inlineKeys(context.rtl);
	if (context.orientation === 'horizontal') {
		if (key === inline.forward) return 'next';
		return key === inline.backward ? 'previous' : null;
	}
	return key === inline.backward ? 'close' : null;
}

export function brnMenubarTarget(
	disabled: readonly boolean[],
	current: number,
	move: BrnMenuMove,
	loop: boolean,
): number {
	const enabled = disabled.map((off, index) => (off ? -1 : index)).filter((index) => index >= 0);
	if (enabled.length === 0) return -1;
	const last = enabled.length - 1;
	if (move === 'first') return enabled[0] ?? -1;
	if (move === 'last') return enabled[last] ?? -1;
	const step = move === 'next' ? 1 : -1;
	const size = disabled.length;
	for (let offset = 1; offset <= size; offset++) {
		const raw = current + step * offset;
		if (!loop && (raw < 0 || raw >= size)) return current;
		const index = ((raw % size) + size) % size;
		if (disabled[index] === false) return index;
	}
	return current;
}
