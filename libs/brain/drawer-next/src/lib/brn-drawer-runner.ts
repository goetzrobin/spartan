import { DestroyRef, NgZone, type SimpleChange, inject } from '@angular/core';
import { BrnTimeExecutor, brnOwnEvent } from '@spartan-ng/brain/core';
import type { BrnPopover } from '@spartan-ng/brain/popover-next';
import type { BrnDrawerRunTarget, BrnDrawerTimeCommand } from './brn-drawer-token';
import { brnDrawerSwipeDismiss } from './brn-drawer-viewport';
import { type BrnDrawerContext, brnDrawerSnapChangeReason } from './model/brn-drawer-model';
import type { BrnDrawerProgramCommand, BrnDrawerProgramEvent } from './model/brn-drawer-program';

export const BRN_DRAWER_UNSET_CONTEXT: BrnDrawerContext = {
	swipeDirection: 'down',
	snapPoints: [],
	defaultSnapPoint: null,
	snapToSequentialPoints: false,
	swipeEnabled: false,
};

function brnDrawerTimeExecutor(target: {
	send(event: BrnDrawerProgramEvent): void;
}): BrnTimeExecutor<BrnDrawerTimeCommand> {
	return new BrnTimeExecutor<BrnDrawerTimeCommand>({
		destroyRef: inject(DestroyRef),
		zone: inject(NgZone),
		finished: (ended) => {
			target.send({ type: 'open-input-frame-ended', outcome: ended.outcome });
		},
	});
}

export function brnDrawerRunTarget(
	drawer: Pick<BrnDrawerRunTarget, 'snapPointChange' | 'snapPointChangeDetails' | 'send'>,
	popover: BrnPopover,
	touch: BrnDrawerRunTarget['touch'],
): BrnDrawerRunTarget {
	return {
		time: brnDrawerTimeExecutor(drawer),
		snapPointChange: drawer.snapPointChange,
		snapPointChangeDetails: drawer.snapPointChangeDetails,
		popup: () => popover.parts.content(),
		requestSwipeClose: () => brnDrawerSwipeDismiss(popover),
		touch,
		send: (event) => {
			drawer.send(event);
		},
	};
}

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
