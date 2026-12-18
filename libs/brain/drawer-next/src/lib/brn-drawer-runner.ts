import { brnOwnEvent } from '@spartan-ng/brain/core';
import { brnDrawerCapturablePointer } from './brn-drawer-dom';
import type { BrnDrawerRunTarget } from './brn-drawer-token';
import type { BrnDrawerProgramCommand } from './model/brn-drawer-program';

export function brnRunDrawerCommand(command: BrnDrawerProgramCommand, target: BrnDrawerRunTarget): void {
	switch (command.type) {
		case 'capture-pointer': {
			const popup = target.popup();
			if (popup !== null && brnDrawerCapturablePointer(command.pointerId)) popup.setPointerCapture(command.pointerId);
			return;
		}
		case 'release-pointer': {
			const popup = target.popup();
			if (popup?.hasPointerCapture(command.pointerId) === true) popup.releasePointerCapture(command.pointerId);
			return;
		}
		case 'request-swipe-close': {
			target.send({ type: 'swipe-close-answered', answer: target.requestSwipeClose() });
			return;
		}
		case 'ask-snap-point-change': {
			target.snapPointChangeDetails.emit({
				snapPoint: command.value,
				reason: command.reason,
				event: brnOwnEvent(),
				cancel: () => {
					target.send({ type: 'snap-change-cancelled', ask: command.ask });
				},
			});
			target.send({ type: 'snap-change-answered', ask: command.ask });
			return;
		}
		case 'emit-snap-point-change': {
			target.snapPointChange.emit(command.value);
			return;
		}
	}
}
