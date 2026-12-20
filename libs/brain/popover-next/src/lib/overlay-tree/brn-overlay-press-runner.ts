import { DestroyRef, NgZone, inject } from '@angular/core';
import { type BrnTimeCommand, BrnTimeExecutor, brnProgram } from '@spartan-ng/brain/core';
import {
	type BrnOverlayPressCommand,
	type BrnOverlayPressEvent,
	type BrnOverlayPressTimer,
	brnInitialOverlayPress,
	brnOverlayPresentFor,
	brnOverlayPressCause,
	brnOverlayPressPath,
	nextBrnOverlayPress,
} from '../model/brn-overlay-press';
import type { BrnOverlayTouchDrag } from '../model/brn-overlay-touch';
import { brnOutsidePlace } from './brn-overlay-press';
import type { BrnOutsidePress, BrnOverlayRegistration } from './brn-overlay-registration';

export type BrnOverlayDrag = BrnOverlayTouchDrag<Element, BrnOverlayRegistration>;

export type BrnOverlayPressSent = BrnOverlayPressEvent<Element, BrnOverlayRegistration, Event>;

export class BrnOverlayPressRunner {
	private readonly _time = new BrnTimeExecutor<BrnTimeCommand<BrnOverlayPressTimer>>({
		destroyRef: inject(DestroyRef),
		zone: inject(NgZone),
		finished: (ended) => {
			if (ended.outcome === 'completed') this.send({ type: 'press-end-elapsed' });
		},
	});
	private readonly _program = brnProgram({
		initial: brnInitialOverlayPress<Element, BrnOverlayRegistration, Event>(),
		update: nextBrnOverlayPress<Element, BrnOverlayRegistration, Event>,
		run: (command: BrnOverlayPressCommand) => {
			this._run(command);
		},
	});

	constructor(private readonly _open: () => readonly BrnOverlayRegistration[]) {}

	public send(event: BrnOverlayPressSent): void {
		this._program.send(event);
	}

	public click(outside: readonly BrnOverlayRegistration[]): readonly BrnOverlayRegistration[] {
		const outcome = this._program.send({ type: 'click', outside });
		return outcome.kind === 'stepped' && outcome.result.kind === 'click' ? outcome.result.closes : [];
	}

	public dragged(moved: Extract<BrnOverlayPressSent, { type: 'touch-moved' }>): BrnOverlayDrag | null {
		const outcome = this._program.send(moved);
		return outcome.kind === 'stepped' && outcome.result.kind === 'dragged' ? outcome.result.start : null;
	}

	public path(): readonly Element[] | null {
		return brnOverlayPressPath(this._program.state());
	}

	public seen(): readonly BrnOverlayRegistration[] {
		return this._program.state().seen;
	}

	public placed(press: BrnOutsidePress, overlay: BrnOverlayRegistration): BrnOutsidePress {
		const backdrops = this._open().map((open) => open.backdrop?.() ?? null);
		const present = brnOverlayPresentFor(this._program.state(), overlay);
		return { ...press, place: brnOutsidePlace(press.target, present, backdrops) };
	}

	public prevented(): boolean {
		return brnOverlayPressCause(this._program.state())?.defaultPrevented === true;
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
