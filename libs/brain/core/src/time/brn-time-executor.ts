import type { DestroyRef, NgZone } from '@angular/core';
import type { BrnMs } from '@spartan-ng/brain/core/pure';
import { brnFiniteAnimations } from './brn-finite-animations';
import { type BrnTimeOutcome, type BrnTimeOutcomes, type BrnTimeSurface, brnTimeStart } from './brn-time';

export type BrnTimeCommand<Token> =
	| { readonly type: 'after-frame'; readonly token: Token }
	| { readonly type: 'after-delay'; readonly delay: BrnMs; readonly token: Token }
	| {
			readonly type: 'after-animations';
			readonly element: HTMLElement | null;
			readonly subtree?: boolean;
			readonly token: Token;
	  };

export type BrnTimeEnded<Command extends BrnTimeCommand<unknown>> =
	Command extends BrnTimeCommand<unknown>
		? {
				readonly command: Command['type'];
				readonly token: Command['token'];
				readonly outcome: BrnTimeOutcomes[Command['type']];
			}
		: never;

export interface BrnTimeExecutorHost<Command extends BrnTimeCommand<unknown>> {
	readonly destroyRef: DestroyRef;
	readonly zone: NgZone;
	finished(ended: BrnTimeEnded<Command>): void;
}

interface BrnTimeWait<Command> {
	readonly command: Command;
	readonly stop: () => void;
}

export class BrnTimeExecutor<Command extends BrnTimeCommand<unknown>> {
	private readonly _waits = new Map<object, BrnTimeWait<Command>>();

	constructor(private readonly _host: BrnTimeExecutorHost<Command>) {
		if (_host.destroyRef.destroyed) return;
		_host.destroyRef.onDestroy(() => {
			this.cancelAll();
		});
	}

	public run(command: Command): void {
		if (this._host.destroyRef.destroyed) return;
		const start = brnTimeStart(command.type, brnTimeSurface(command));
		if (start === 'refuse') {
			this._deliver(command, 'refused');
			return;
		}
		const key = {};
		const finish = (outcome: BrnTimeOutcome) => {
			this._finish(key, outcome);
		};
		const stop = this._host.zone.runOutsideAngular(() =>
			start === 'end-unanimated' ? brnAfterAnimations([], finish) : this._start(command, finish),
		);
		this._waits.set(key, { command, stop });
	}

	public cancel(token: Command['token']): void {
		for (const [key, wait] of this._waits) {
			if (wait.command.token !== token) continue;
			wait.stop();
			this._waits.delete(key);
		}
	}

	public cancelAll(): void {
		for (const wait of this._waits.values()) wait.stop();
		this._waits.clear();
	}

	private _start(command: BrnTimeCommand<unknown>, finish: (outcome: BrnTimeOutcome) => void): () => void {
		switch (command.type) {
			case 'after-frame': {
				const frame = requestAnimationFrame(() => {
					finish('completed');
				});
				return () => {
					cancelAnimationFrame(frame);
				};
			}
			case 'after-delay': {
				const timeout = setTimeout(() => {
					finish('completed');
				}, command.delay);
				return () => {
					clearTimeout(timeout);
				};
			}
			case 'after-animations': {
				return brnAfterAnimations(
					command.element === null ? [] : brnFiniteAnimations(command.element, { subtree: command.subtree === true }),
					finish,
				);
			}
		}
	}

	private _finish(key: object, outcome: BrnTimeOutcome): void {
		const wait = this._waits.get(key);
		if (wait === undefined) return;
		this._waits.delete(key);
		this._deliver(wait.command, outcome);
	}

	private _deliver(command: Command, outcome: BrnTimeOutcome): void {
		if (this._host.destroyRef.destroyed) return;
		const ended = { command: command.type, token: command.token, outcome } as BrnTimeEnded<Command>;
		this._host.zone.run(() => {
			this._host.finished(ended);
		});
	}
}

function brnTimeSurface(command: BrnTimeCommand<unknown>): BrnTimeSurface {
	return {
		frames: typeof requestAnimationFrame === 'function',
		animations:
			command.type !== 'after-animations' ||
			command.element === null ||
			typeof command.element.getAnimations === 'function',
	};
}

function brnAfterAnimations(running: readonly Animation[], finish: (outcome: BrnTimeOutcome) => void): () => void {
	void Promise.all(running.map((animation) => animation.finished.then(() => undefined))).then(
		() => {
			finish('completed');
		},
		() => {
			finish('interrupted');
		},
	);
	return () => undefined;
}
