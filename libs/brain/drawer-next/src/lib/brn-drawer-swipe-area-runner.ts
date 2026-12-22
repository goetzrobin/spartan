import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject } from '@angular/core';
import type { BrnPopover } from '@spartan-ng/brain/popover-next';
import { brnDrawerCapturePointer, brnDrawerReleaseClick } from './brn-drawer-dom';
import type { BrnDrawerSwipeAreaCommand } from './model/brn-drawer-swipe-area';

export function brnRunDrawerSwipeAreaCommand(command: BrnDrawerSwipeAreaCommand, popover: BrnPopover): void {
	switch (command.type) {
		case 'guard-swipe-started': {
			popover.behavior.guardSwipe({ type: 'swipe-started', source: command.area });
			return;
		}
		case 'guard-swipe-finished': {
			popover.behavior.guardSwipe({ type: 'swipe-finished', source: command.area });
			return;
		}
		case 'capture-pointer': {
			const area = popover.parts.triggerElement(command.trigger);
			if (area !== null) brnDrawerCapturePointer(area, command.pointerId);
			return;
		}
		case 'release-pointer': {
			const area = popover.parts.triggerElement(command.trigger);
			if (area?.hasPointerCapture(command.pointerId) === true) area.releasePointerCapture(command.pointerId);
			return;
		}
		case 'open-drawer': {
			popover.send({ type: 'swipe-open', trigger: command.trigger, input: command.input });
			return;
		}
		case 'close-drawer': {
			popover.send({ type: 'swipe-dismiss' });
			return;
		}
	}
}

export function brnDrawerGuardReleaseClicks(popover: BrnPopover): void {
	const view = inject(DOCUMENT).defaultView;
	const pressed = () => {
		popover.behavior.guardSwipe({ type: 'pointer-pressed' });
	};
	const clicked = (event: MouseEvent) => {
		popover.behavior.guardSwipe({ type: 'clicked', release: brnDrawerReleaseClick(event) });
	};
	view?.addEventListener('pointerdown', pressed, true);
	view?.addEventListener('click', clicked, true);
	inject(DestroyRef).onDestroy(() => {
		view?.removeEventListener('pointerdown', pressed, true);
		view?.removeEventListener('click', clicked, true);
	});
}
