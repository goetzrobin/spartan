import type { BrnOrientation } from '@spartan-ng/brain/core';

export type BrnNavigationMenuMove = 'next' | 'previous' | 'first' | 'last';

export interface BrnNavigationMenuKeyContext {
	readonly orientation: BrnOrientation;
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

export interface BrnNavigationMenuTabEntry {
	readonly place: 'list' | 'panel';
	readonly disabled: boolean;
}

export interface BrnNavigationMenuTabQuery {
	readonly entries: readonly BrnNavigationMenuTabEntry[];
	readonly current: number;
	readonly owner: number | null;
	readonly shift: boolean;
}

function enabledIn(entries: readonly BrnNavigationMenuTabEntry[], place: 'list' | 'panel'): number[] {
	return entries.flatMap((entry, index) => (entry.place === place && !entry.disabled ? [index] : []));
}

export function brnNavigationMenuTabTarget(query: BrnNavigationMenuTabQuery): number | null {
	const { entries, current, owner, shift } = query;
	const entry = entries[current];
	if (entry === undefined || owner === null) return null;
	const list = enabledIn(entries, 'list');
	const panel = enabledIn(entries, 'panel');
	if (entry.place === 'list') {
		if (!shift) return current === owner ? (panel[0] ?? null) : null;
		return list[list.indexOf(current) - 1] === owner ? (panel.at(-1) ?? null) : null;
	}
	if (!shift) return current === panel.at(-1) ? (list[list.indexOf(owner) + 1] ?? null) : null;
	return current === panel[0] ? owner : null;
}
