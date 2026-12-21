import type { BrnPointerType } from '@spartan-ng/brain/core/pure';

export function brnPointerTypeOf(event: PointerEvent): BrnPointerType {
	if (event.pointerType === 'touch') return 'touch';
	if (event.pointerType === 'pen') return 'pen';
	return 'mouse';
}
