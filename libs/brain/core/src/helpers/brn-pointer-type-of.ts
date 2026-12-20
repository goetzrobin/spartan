import type { BrnPointerType } from '@spartan-ng/brain/core/pure';

export function brnPointerTypeOf(event: MouseEvent): BrnPointerType {
	if (!(event instanceof PointerEvent)) return 'mouse';
	if (event.pointerType === 'touch') return 'touch';
	return event.pointerType === 'pen' ? 'pen' : 'mouse';
}
