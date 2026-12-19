import { DestroyRef, NgZone, inject } from '@angular/core';
import { type BrnTimeCommand, BrnTimeExecutor, brnProgram } from '@spartan-ng/brain/core';
import {
	type BrnOverlayPressCommand,
	type BrnOverlayPressEvent,
	type BrnOverlayPressResult,
	type BrnOverlayPressTimer,
	brnInitialOverlayPress,
	brnOverlayPressPath,
	nextBrnOverlayPress,
} from '../model/brn-overlay-press';
import type { BrnOverlayRegistration } from './brn-overlay-registration';

export type BrnOverlayPressClick = Extract<
	BrnOverlayPressResult<Element, BrnOverlayRegistration>,
	{ readonly kind: 'click' }
>;

const NO_CLICK: BrnOverlayPressClick = { kind: 'click', start: null, seen: [] };

export class BrnOverlayPressRunner {
	private readonly _time = new BrnTimeExecutor<BrnTimeCommand<BrnOverlayPressTimer>>({
		destroyRef: inject(DestroyRef),
		zone: inject(NgZone),
		finished: (ended) => {
			if (ended.outcome === 'completed') this.send({ type: 'press-end-elapsed' });
		},
	});
	private readonly _program = brnProgram({
		initial: brnInitialOverlayPress<Element, BrnOverlayRegistration>(),
		update: nextBrnOverlayPress<Element, BrnOverlayRegistration>,
		run: (command: BrnOverlayPressCommand) => {
			this._run(command);
		},
	});

	public send(event: BrnOverlayPressEvent<Element, BrnOverlayRegistration>): void {
		this._program.send(event);
	}

	public click(): BrnOverlayPressClick {
		const outcome = this._program.send({ type: 'click' });
		return outcome.kind === 'stepped' && outcome.result.kind === 'click' ? outcome.result : NO_CLICK;
	}

	public path(): readonly Element[] | null {
		return brnOverlayPressPath(this._program.state());
	}

	private _run(command: BrnOverlayPressCommand): void {
		switch (command.type) {
			case 'start-timer': {
				this._time.run({ type: 'after-delay', delay: command.ms, token: command.timer });
				return;
			}
			case 'cancel-timer': {
				this._time.cancel(command.timer);
				return;
			}
		}
	}
}
