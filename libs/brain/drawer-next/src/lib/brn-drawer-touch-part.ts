import { brnProgram } from '@spartan-ng/brain/core';
import {
	brnDrawerSelectsText,
	brnDrawerTouchPoint,
	brnDrawerTouchSample,
	brnDrawerTouchScroller,
	brnDrawerTouchSource,
} from './brn-drawer-dom';
import type { BrnDrawerPointerSample, BrnDrawerSwipeSource } from './model/brn-drawer-model';
import {
	type BrnDrawerTouchCommand,
	type BrnDrawerTouchContext,
	type BrnDrawerTouchEvent,
	type BrnDrawerTouchResult,
	type BrnDrawerTouchState,
	brnInitialDrawerTouchState,
	nextBrnDrawerTouchState,
} from './model/brn-drawer-touch';

export interface BrnDrawerTouchHost {
	readonly view: Window | null;
	context(): BrnDrawerTouchContext;
	popup(): HTMLElement | null;
	drive(source: BrnDrawerSwipeSource, pointer: BrnDrawerPointerSample): void;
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
			point: brnDrawerTouchPoint(touch),
			fingers: event.touches.length,
			cancelable: event.cancelable,
			selectsText: popup !== null && brnDrawerSelectsText(popup),
			scroller: brnDrawerTouchScroller(event.target, this._host.context().swipeDirection),
		});
		switch (result.kind) {
			case 'block': {
				if (result.prevent) event.preventDefault();
				event.stopPropagation();
				return;
			}
			case 'drive': {
				if (result.prevent) event.preventDefault();
				event.stopPropagation();
				this._host.drive(brnDrawerTouchSource(touch), brnDrawerTouchSample(touch, event));
				return;
			}
			case 'none':
			case 'leave':
			case 'press':
			case 'release':
			case 'cancel': {
				return;
			}
		}
	};

	public send(event: BrnDrawerTouchEvent): BrnDrawerTouchResult {
		const outcome = this._program.send(event);
		return outcome.kind === 'stepped' ? outcome.result : NOT_STEPPED;
	}

	private _run(command: BrnDrawerTouchCommand): void {
		switch (command.type) {
			case 'listen-touch-moves': {
				this._host.view?.addEventListener('touchmove', this._moved, LISTENER);
				return;
			}
			case 'unlisten-touch-moves': {
				this._host.view?.removeEventListener('touchmove', this._moved, LISTENER);
				return;
			}
		}
	}
}
