import type { BrnSequenceMove } from '@spartan-ng/brain/core';
import type { BrnCommandContext, BrnCommandKeyPress, BrnCommandStop } from './brn-command-model';

export type BrnCommandDirection = 'down' | 'up';

export type BrnCommandKeyAction =
	| { readonly kind: 'move'; readonly move: BrnSequenceMove }
	| { readonly kind: 'jump-group'; readonly direction: BrnCommandDirection }
	| { readonly kind: 'select' }
	| { readonly kind: 'edit' }
	| { readonly kind: 'ignore' };

const VIM_DOWN: readonly string[] = ['j', 'n'];
const VIM_UP: readonly string[] = ['k', 'p'];

function directionOf(press: BrnCommandKeyPress, vimBindings: boolean): BrnCommandDirection | null {
	if (press.key === 'ArrowDown') return 'down';
	if (press.key === 'ArrowUp') return 'up';
	if (!vimBindings || !press.modifiers.includes('Control')) return null;
	const key = press.key.toLowerCase();
	if (VIM_DOWN.includes(key)) return 'down';
	if (VIM_UP.includes(key)) return 'up';
	return null;
}

export function brnCommandKeyAction(press: BrnCommandKeyPress, vimBindings: boolean): BrnCommandKeyAction {
	if (press.composing) return { kind: 'ignore' };
	if (press.key === 'Enter') return { kind: 'select' };
	if (press.key === 'Home' || press.key === 'End') return { kind: 'edit' };
	const direction = directionOf(press, vimBindings);
	if (direction === null) return { kind: 'ignore' };
	if (press.modifiers.includes('Meta')) return { kind: 'move', move: direction === 'down' ? 'last' : 'first' };
	if (press.modifiers.includes('Alt')) return { kind: 'jump-group', direction };
	return { kind: 'move', move: direction === 'down' ? 'next' : 'previous' };
}

export function brnCommandGroupTarget(
	context: BrnCommandContext,
	direction: BrnCommandDirection,
): BrnCommandStop | null {
	const enabled = context.stops.filter((stop) => !stop.disabled);
	const current = enabled.find((stop) => stop.key === context.highlighted);
	if (current === undefined || current.group === null) return null;
	const order = [...new Set(enabled.flatMap((stop) => (stop.group === null ? [] : [stop.group])))];
	const target = order[order.indexOf(current.group) + (direction === 'down' ? 1 : -1)];
	return enabled.find((stop) => target !== undefined && stop.group === target) ?? null;
}
