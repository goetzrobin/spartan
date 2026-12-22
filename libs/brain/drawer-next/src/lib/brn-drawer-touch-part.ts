import { brnProgram } from '@spartan-ng/brain/core';
import {
	brnDrawerSelectsText,
	brnDrawerTouchPressesPopup,
	brnDrawerTouchSample,
	brnDrawerTouchScroller,
	brnDrawerTouchSource,
} from './brn-drawer-dom';
import type { BrnDrawerEvent } from './model/brn-drawer-model';
import { brnInitialDrawerTouchState, nextBrnDrawerTouchState } from './model/brn-drawer-touch';
import type {
	BrnDrawerTouchCommand,
	BrnDrawerTouchContext,
	BrnDrawerTouchEvent,
	BrnDrawerTouchResult,
	BrnDrawerTouchState,
} from './model/brn-drawer-touch-model';

export interface BrnDrawerTouchHost {
	readonly view: Window | null;
	context(): BrnDrawerTouchContext;
	popup(): HTMLElement | null;
	send(event: BrnDrawerEvent): void;
}

const NOT_STEPPED: BrnDrawerTouchResult = { kind: 'none' };
const LISTENER: AddEventListenerOptions = { capture: true, passive: false };

export class BrnDrawerTouchArbiter {
	private readonly _program = brnProgram<
		BrnDrawerTouchState,
		BrnDrawerTouchEvent,
		BrnDrawerTouchCommand,
		BrnDrawerTouchResult
	>({
		initial: brnInitialDrawerTouchState(),
		update: (state, event) => nextBrnDrawerTouchState(state, event, this._host.context()),
		run: (command) => {
			this._run(command);
		},
	});
	public readonly state = this._program.state;

	constructor(private readonly _host: BrnDrawerTouchHost) {}

	private readonly _moved = (event: TouchEvent): void => {
		const touch = event.touches[0];
		if (touch === undefined) return;
		const popup = this._host.popup();
		const result = this.send({
			type: 'touch-moved',
			source: brnDrawerTouchSource(touch),
			sample: brnDrawerTouchSample(touch, event),
			fingers: event.touches.length,
			pressesPopup: popup !== null && brnDrawerTouchPressesPopup(touch, popup, this._host.context().swipeDirection),
			cancelable: event.cancelable,
			selectsText: popup !== null && brnDrawerSelectsText(popup),
			scroller: brnDrawerTouchScroller(event.target, this._host.context().swipeDirection),
		});
		switch (result.kind) {
			case 'block':
			case 'drive': {
				if (result.prevent) event.preventDefault();
				event.stopPropagation();
				return;
			}
			case 'none':
			case 'leave': {
				return;
			}
		}
	};

	public send(event: BrnDrawerTouchEvent): BrnDrawerTouchResult {
		const outcome = this._program.send(event);
		return outcome.kind === 'stepped' ? outcome.result : NOT_STEPPED;
	}

	public listen(): void {
		this._host.view?.addEventListener('touchmove', this._moved, LISTENER);
	}

	public unlisten(): void {
		this._host.view?.removeEventListener('touchmove', this._moved, LISTENER);
	}

	private _run(command: BrnDrawerTouchCommand): void {
		switch (command.type) {
			case 'press-swipe': {
				this._host.send({
					type: 'swipe-pressed',
					baseline: command.baseline,
					source: command.source,
					pointer: command.pointer,
				});
				return;
			}
			case 'drive-swipe': {
				this._host.send({ type: 'swipe-moved', source: command.source, pointer: command.pointer });
				return;
			}
			case 'release-swipe': {
				this._host.send({ type: 'swipe-released', source: command.source, pointer: command.pointer });
				return;
			}
			case 'cancel-swipe': {
				this._host.send({ type: 'swipe-cancelled', source: command.source });
				return;
			}
		}
	}
}
