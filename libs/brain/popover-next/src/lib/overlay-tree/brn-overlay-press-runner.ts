import { DestroyRef, NgZone, inject } from '@angular/core';
import { type BrnTimeCommand, BrnTimeExecutor, brnProgram } from '@spartan-ng/brain/core';
import {
	type BrnOverlayPressCommand,
	type BrnOverlayPressEvent,
	type BrnOverlayPressTimer,
	brnInitialOverlayPress,
	nextBrnOverlayPress,
} from '../model/brn-overlay-press';
import { brnOverlayPresentFor, brnOverlayPressCause, brnOverlayPressPath } from '../model/brn-overlay-press-derived';
import type { BrnOverlayPressInput, BrnOverlayPressMoment } from '../model/brn-overlay-press-policy';
import type { BrnOverlayTouchStart } from '../model/brn-overlay-touch';
import { brnOutsidePlace } from './brn-overlay-press';
import type { BrnOutsidePress, BrnOverlayRegistration } from './brn-overlay-registration';

export type BrnOverlayDrag = BrnOverlayTouchStart<Element, BrnOverlayRegistration>;

export type BrnOverlayPressSent = BrnOverlayPressEvent<Element, BrnOverlayRegistration, Event>;

export class BrnOverlayPressRunner {
	private readonly _time = new BrnTimeExecutor<BrnTimeCommand<BrnOverlayPressTimer>>({
		destroyRef: inject(DestroyRef),
		zone: inject(NgZone),
		finished: (ended) => {
			if (ended.outcome === 'completed') this._elapsed(ended.token);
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

	public closes(event: BrnOverlayPressSent): readonly BrnOverlayRegistration[] {
		const outcome = this._program.send(event);
		if (outcome.kind !== 'stepped') return [];
		switch (outcome.result.kind) {
			case 'press':
			case 'tap':
			case 'click': {
				return outcome.result.closes;
			}
			case 'none':
			case 'dragged':
			case 'lifted': {
				return [];
			}
		}
	}

	public ended(event: BrnOverlayPressSent): BrnOverlayDrag | null {
		const outcome = this._program.send(event);
		if (outcome.kind !== 'stepped') return null;
		switch (outcome.result.kind) {
			case 'dragged':
			case 'lifted': {
				return outcome.result.start;
			}
			case 'none':
			case 'press':
			case 'tap':
			case 'click': {
				return null;
			}
		}
	}

	public input(): BrnOverlayPressInput {
		return this._program.state().input;
	}

	public path(): readonly Element[] | null {
		return brnOverlayPressPath(this._program.state());
	}

	public seen(): readonly BrnOverlayRegistration[] {
		return this._program.state().seen;
	}

	public tell(
		event: Event,
		closes: readonly BrnOverlayRegistration[],
		moment: BrnOverlayPressMoment,
		press: BrnOutsidePress,
	): void {
		for (const overlay of [...closes].reverse()) overlay.onOutsidePress(this._placed(press, overlay), event, moment);
	}

	private _placed(press: BrnOutsidePress, overlay: BrnOverlayRegistration): BrnOutsidePress {
		const backdrops = this._open().map((open) => open.backdrop?.() ?? null);
		const present = brnOverlayPresentFor(this._program.state(), overlay);
		return { ...press, place: brnOutsidePlace(press.target, present, backdrops) };
	}

	public prevented(): boolean {
		return brnOverlayPressCause(this._program.state())?.defaultPrevented === true;
	}

	private _elapsed(timer: BrnOverlayPressTimer): void {
		switch (timer) {
			case 'press-end': {
				this.send({ type: 'press-end-elapsed' });
				return;
			}
			case 'touch-hold': {
				this.send({ type: 'touch-hold-elapsed' });
				return;
			}
		}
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
