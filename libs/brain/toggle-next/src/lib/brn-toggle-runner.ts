import type { OutputEmitterRef } from '@angular/core';
import type { BrnToggleCommand, BrnToggleEvent } from './model/brn-toggle-model';

export type BrnToggleChangeListener = (pressed: boolean) => void;
export type BrnToggleTouchedListener = () => void;
export type BrnToggleDirectiveEvent = BrnToggleEvent<BrnToggleChangeListener, BrnToggleTouchedListener>;
export type BrnToggleDirectiveCommand = BrnToggleCommand<BrnToggleChangeListener, BrnToggleTouchedListener>;

export interface BrnToggleChangeDetails {
	readonly pressed: boolean;
	cancel(): void;
}

export interface BrnToggleRunTarget {
	readonly pressedChange: OutputEmitterRef<boolean>;
	readonly pressedChangeDetails: OutputEmitterRef<BrnToggleChangeDetails>;
	send(event: BrnToggleDirectiveEvent): void;
}

export function brnRunToggleCommand(command: BrnToggleDirectiveCommand, target: BrnToggleRunTarget): void {
	switch (command.type) {
		case 'ask-change': {
			try {
				target.pressedChangeDetails.emit({
					pressed: command.pressed,
					cancel: () => {
						target.send({ type: 'change-cancelled', ask: command.ask });
					},
				});
			} finally {
				target.send({ type: 'change-answered', ask: command.ask });
			}
			return;
		}
		case 'emit-pressed-change': {
			target.pressedChange.emit(command.pressed);
			return;
		}
		case 'report-form-change': {
			command.to(command.pressed);
			return;
		}
		case 'report-form-touched': {
			command.to();
			return;
		}
	}
}
