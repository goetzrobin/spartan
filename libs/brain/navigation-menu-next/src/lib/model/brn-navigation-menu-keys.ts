export type BrnNavigationMenuMove = 'next' | 'previous' | 'first' | 'last';

export interface BrnNavigationMenuKeyContext {
	readonly orientation: 'horizontal' | 'vertical';
	readonly rtl: boolean;
}

function inlineKeys(rtl: boolean): { forward: string; backward: string } {
	return rtl ? { forward: 'ArrowLeft', backward: 'ArrowRight' } : { forward: 'ArrowRight', backward: 'ArrowLeft' };
}

export function brnNavigationMenuListKey(
	key: string,
	context: BrnNavigationMenuKeyContext,
): BrnNavigationMenuMove | null {
	if (key === 'Home') return 'first';
	if (key === 'End') return 'last';
	if (context.orientation === 'vertical') {
		if (key === 'ArrowDown') return 'next';
		return key === 'ArrowUp' ? 'previous' : null;
	}
	const inline = inlineKeys(context.rtl);
	if (key === inline.forward) return 'next';
	return key === inline.backward ? 'previous' : null;
}

export function brnNavigationMenuContentKey(key: string, rtl: boolean): BrnNavigationMenuMove | null {
	if (key === 'ArrowDown') return 'next';
	if (key === 'ArrowUp') return 'previous';
	return brnNavigationMenuListKey(key, { orientation: 'horizontal', rtl });
}

export function brnNavigationMenuOpenKey(key: string, context: BrnNavigationMenuKeyContext): boolean {
	if (context.orientation === 'horizontal') return key === 'ArrowDown';
	return key === inlineKeys(context.rtl).forward;
}

export function brnNavigationMenuTarget(
	disabled: readonly boolean[],
	current: number,
	move: BrnNavigationMenuMove,
	loop: boolean,
): number {
	const size = disabled.length;
	if (move === 'first') return disabled.indexOf(false);
	if (move === 'last') return disabled.lastIndexOf(false);
	const step = move === 'next' ? 1 : -1;
	for (let offset = 1; offset <= size; offset++) {
		const raw = current + step * offset;
		if (!loop && (raw < 0 || raw >= size)) return current;
		const index = ((raw % size) + size) % size;
		if (disabled[index] === false) return index;
	}
	return current;
}
