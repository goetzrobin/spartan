import type { BrnSequenceMove } from './sequence-move';

export function brnWrapIndex(index: number, count: number): number {
	return ((index % count) + count) % count;
}

export function brnNextIndex(count: number, current: number, move: BrnSequenceMove, loop: boolean): number {
	if (count <= 0) return -1;
	switch (move) {
		case 'first': {
			return 0;
		}
		case 'last': {
			return count - 1;
		}
		case 'next': {
			if (current < 0) return 0;
			if (current < count - 1) return current + 1;
			return loop ? 0 : current;
		}
		case 'previous': {
			if (current < 0) return count - 1;
			if (current > 0) return current - 1;
			return loop ? count - 1 : current;
		}
	}
}

export function brnNextEnabledIndex(
	disabled: readonly boolean[],
	current: number,
	move: BrnSequenceMove,
	loop: boolean,
): number {
	const size = disabled.length;
	if (move === 'first') return disabled.indexOf(false);
	if (move === 'last') return disabled.lastIndexOf(false);
	const step = move === 'next' ? 1 : -1;
	for (let offset = 1; offset <= size; offset++) {
		const raw = current + step * offset;
		if (!loop && (raw < 0 || raw >= size)) return current;
		const index = brnWrapIndex(raw, size);
		if (disabled[index] === false) return index;
	}
	return current;
}
