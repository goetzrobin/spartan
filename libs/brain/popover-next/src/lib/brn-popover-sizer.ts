import { DestroyRef, type Injector, NgZone, afterNextRender } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import type { BrnPopoverViewportRef } from './brn-popover-registry';
import { brnMeasurePopupSize, brnWritePopupSize, brnWritePositionerSize } from './brn-popover-size-dom';
import { type BrnTimeCommand, BrnTimeExecutor } from './brn-popover-time-executor';
import type { BrnPopoverOwnerChange } from './model/brn-popover-owner-change';
import {
	BRN_POPOVER_AUTO_RESIZE,
	type BrnPopoverSizeCommand,
	type BrnPopoverSizeEvent,
	type BrnPopoverSizeState,
	brnPopoverSizeEventOf,
	brnPopoverSizeWaitEnded,
	initialBrnPopoverSizeState,
} from './model/brn-popover-size';
import { nextBrnPopoverSizeState } from './model/brn-popover-size-steps';

export interface BrnPopoverSizerHost {
	readonly injector: Injector;
	content(): HTMLElement | null;
	positioner(): HTMLElement | null;
	viewport(): BrnPopoverViewportRef | null;
}

type BrnSizeWait = Exclude<BrnTimeCommand<number>, { readonly type: 'after-delay' }>;

export class BrnPopoverSizer {
	private readonly _time: BrnTimeExecutor<BrnSizeWait>;
	private readonly _program = brnProgram<BrnPopoverSizeState, BrnPopoverSizeEvent, BrnPopoverSizeCommand, null>({
		initial: initialBrnPopoverSizeState(),
		update: (state, event) => ({
			...nextBrnPopoverSizeState(state, event, this._host.viewport()?.sizing ?? BRN_POPOVER_AUTO_RESIZE),
			result: null,
		}),
		run: (command) => {
			this._run(command);
		},
	});

	constructor(private readonly _host: BrnPopoverSizerHost) {
		this._time = new BrnTimeExecutor<BrnSizeWait>({
			destroyRef: _host.injector.get(DestroyRef),
			zone: _host.injector.get(NgZone),
			finished: (ended) => {
				switch (ended.command) {
					case 'after-frame': {
						this._program.send({ type: 'frame-painted', run: ended.token });
						return;
					}
					case 'after-animations': {
						this._program.send(brnPopoverSizeWaitEnded(ended.token, ended.outcome));
						return;
					}
				}
			},
		});
	}

	public viewportChanged(registered: boolean, open: boolean): void {
		this._program.send(registered ? { type: 'viewport-registered', open } : { type: 'viewport-removed' });
	}

	public ownerChanged(change: BrnPopoverOwnerChange): void {
		const event = brnPopoverSizeEventOf(change);
		if (event !== null) this._program.send(event);
	}

	public contentSwapped(): void {
		this._program.send({ type: 'content-swapped' });
	}

	private _run(command: BrnPopoverSizeCommand): void {
		switch (command.type) {
			case 'measure': {
				afterNextRender(
					{
						write: () => {
							this._measure(command.run);
						},
					},
					{ injector: this._host.injector },
				);
				return;
			}
			case 'write-size-variables': {
				brnWritePopupSize(this._host.content(), command.popup);
				brnWritePositionerSize(this._host.positioner(), command.positioner);
				return;
			}
			case 'await-frame': {
				const start = this._time.run({ type: 'after-frame', token: command.run });
				if (start === 'refuse') this._program.send({ type: 'frame-refused', run: command.run });
				return;
			}
			case 'await-animations': {
				this._time.run({ type: 'after-animations', element: this._host.content(), token: command.run });
				return;
			}
		}
	}

	private _measure(run: number): void {
		const popup = this._host.content();
		const positioner = this._host.positioner();
		const viewport = this._host.viewport();
		if (popup === null || positioner === null || viewport === null) {
			this._program.send({ type: 'measure-skipped', run });
			return;
		}
		const measured = brnMeasurePopupSize(popup, positioner, () => viewport.measuring());
		this._program.send({ type: 'content-measured', run, ...measured });
	}
}
