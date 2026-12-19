import type { SimpleChange } from '@angular/core';
import { brnOwnEvent } from '@spartan-ng/brain/core';
import type { BrnDrawerRunTarget } from './brn-drawer-token';
import { type BrnDrawerContext, brnDrawerSnapChangeReason } from './model/brn-drawer-model';
import type { BrnDrawerProgramCommand } from './model/brn-drawer-program';

export const BRN_DRAWER_UNSET_CONTEXT: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [],
	defaultSnapPoint: null,
	snapToSequentialPoints: false,
	swipeEnabled: false,
};

export function brnDrawerChangedLater(change: SimpleChange | undefined): boolean {
	return change !== undefined && !change.firstChange;
}

export function brnRunDrawerCommand(command: BrnDrawerProgramCommand, target: BrnDrawerRunTarget): void {
	switch (command.type) {
		case 'capture-pointer': {
			const popup = target.popup();
			popup?.setPointerCapture(command.pointerId);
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
		case 'wait-open-input-frame': {
			target.time.cancel('open-input');
			target.time.run({ type: 'after-frame', token: 'open-input' });
			return;
		}
		case 'cancel-open-input-frame': {
			target.time.cancel('open-input');
			return;
		}
		case 'listen-touch-moves': {
			target.touch.listen();
			return;
		}
		case 'unlisten-touch-moves': {
			target.touch.unlisten();
			return;
		}
		case 'ask-snap-point-change': {
			target.snapPointChangeDetails.emit({
				snapPoint: command.change.value,
				reason: brnDrawerSnapChangeReason(command.change),
				event: brnOwnEvent(),
				cancel: () => {
					target.send({ type: 'snap-change-cancelled', ask: command.ask });
				},
			});
			target.send({ type: 'snap-change-answered', ask: command.ask });
			return;
		}
		case 'emit-snap-point-change': {
			target.snapPointChange.emit(command.change.value);
			return;
		}
	}
}
