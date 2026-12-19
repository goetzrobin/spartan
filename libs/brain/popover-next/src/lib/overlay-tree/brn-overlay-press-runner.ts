import { DestroyRef, NgZone, inject } from '@angular/core';
import { type BrnTimeCommand, BrnTimeExecutor, brnProgram } from '@spartan-ng/brain/core';
import {
	type BrnOverlayPressCommand,
	type BrnOverlayPressEvent,
	type BrnOverlayPressTimer,
	brnInitialOverlayPress,
	brnOverlayAddedFor,
	brnOverlayPressCause,
	brnOverlayPressPath,
	nextBrnOverlayPress,
} from '../model/brn-overlay-press';
import { brnAddedElements, brnOutsidePlace } from './brn-overlay-press';
import type { BrnOutsidePress, BrnOverlayRegistration } from './brn-overlay-registration';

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

	private readonly _additions =
		typeof MutationObserver === 'function'
			? new MutationObserver((records) => {
					this.send({ type: 'nodes-added', nodes: brnAddedElements(records), open: this._open() });
				})
			: null;

	constructor(private readonly _open: () => readonly BrnOverlayRegistration[]) {}

	public send(event: BrnOverlayPressSent): void {
		this._program.send(event);
	}

	public watchAdditions(body: HTMLElement): void {
		this._additions?.observe(body, { childList: true });
	}

	public unwatchAdditions(): void {
		this._additions?.disconnect();
	}

	public click(outside: readonly BrnOverlayRegistration[]): readonly BrnOverlayRegistration[] {
		const outcome = this._program.send({ type: 'click', outside });
		return outcome.kind === 'stepped' && outcome.result.kind === 'click' ? outcome.result.closes : [];
	}

	public path(): readonly Element[] | null {
		return brnOverlayPressPath(this._program.state());
	}

	public seen(): readonly BrnOverlayRegistration[] {
		return this._program.state().seen;
	}

	public placed(press: BrnOutsidePress, overlay: BrnOverlayRegistration): BrnOutsidePress {
		const backdrops = this._open().map((open) => open.backdrop?.() ?? null);
		const added = brnOverlayAddedFor(this._program.state(), overlay).filter(
			(node) => !backdrops.some((backdrop) => backdrop !== null && node.contains(backdrop)),
		);
		return { ...press, place: brnOutsidePlace(press.target, added) };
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
