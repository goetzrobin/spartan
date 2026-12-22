import type { BrnPointerType } from '@spartan-ng/brain/core';

export function brnSelectReleaseClick(release: MouseEvent, pointerType: BrnPointerType): PointerEvent {
	return new PointerEvent('click', {
		bubbles: true,
		cancelable: true,
		composed: true,
		detail: 1,
		pointerType,
		shiftKey: release.shiftKey,
		ctrlKey: release.ctrlKey,
		altKey: release.altKey,
		metaKey: release.metaKey,
	});
}
