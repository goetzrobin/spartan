import { brnOwnEvent } from '@spartan-ng/brain/core';
import { brnDrawerCapturablePointer } from './brn-drawer-dom';
import type { BrnDrawerRunTarget, BrnDrawerSnapPointChangeReason } from './brn-drawer-token';
import type { BrnDrawerChangeReason } from './model/brn-drawer-model';
import type { BrnDrawerProgramCommand } from './model/brn-drawer-program';

function reasonOf(reason: BrnDrawerChangeReason, target: BrnDrawerRunTarget): BrnDrawerSnapPointChangeReason {
	switch (reason) {
		case 'swipe': {
			return 'swipe';
		}
		case 'close': {
			return target.closeReason();
		}
		case 'none': {
			return 'none';
		}
	}
}

function answerSwipeClose(target: BrnDrawerRunTarget): void {
	switch (target.requestSwipeClose()) {
		case 'closing': {
			target.send({ type: 'swipe-close-answered', accepted: true });
			return;
		}
		case 'refused': {
			target.send({ type: 'swipe-close-answered', accepted: false });
			return;
		}
		case 'waits-for-parent': {
			target.afterRender(() => {
				target.send({ type: 'swipe-close-answered', accepted: !target.stillOpen() });
			});
			return;
		}
	}
}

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
			answerSwipeClose(target);
			return;
		}
		case 'ask-snap-point-change': {
			target.snapPointChangeDetails.emit({
				snapPoint: command.value,
				reason: reasonOf(command.reason, target),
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
