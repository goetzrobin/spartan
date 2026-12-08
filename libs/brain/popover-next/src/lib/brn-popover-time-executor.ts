import type { DestroyRef, NgZone } from '@angular/core';
import type { BrnMs } from '@spartan-ng/brain/core';

export type BrnTimeCommand<Token> =
	| { readonly type: 'after-frame'; readonly token: Token }
	| { readonly type: 'after-delay'; readonly delay: BrnMs; readonly token: Token }
	| { readonly type: 'after-animations'; readonly element: HTMLElement | null; readonly token: Token };

export type BrnTimeOutcome = 'completed' | 'interrupted';

export interface BrnTimeExecutorHost<Token> {
	readonly destroyRef: DestroyRef;
	readonly zone: NgZone;
	finished(token: Token, outcome: BrnTimeOutcome): void;
}

interface BrnTimeWait<Token> {
	readonly token: Token;
	readonly stop: () => void;
}

export class BrnTimeExecutor<Token> {
	private readonly _waits = new Map<object, BrnTimeWait<Token>>();

	constructor(private readonly _host: BrnTimeExecutorHost<Token>) {
		if (_host.destroyRef.destroyed) return;
		_host.destroyRef.onDestroy(() => {
			this.cancelAll();
		});
	}

	public run(command: BrnTimeCommand<Token>): void {
		if (this._host.destroyRef.destroyed) return;
		const key = {};
		const finish = (outcome: BrnTimeOutcome) => {
			this._finish(key, outcome);
		};
		const stop = this._host.zone.runOutsideAngular(() => this._start(command, finish));
		this._waits.set(key, { token: command.token, stop });
	}

	public cancel(token: Token): void {
		for (const [key, wait] of this._waits) {
			if (wait.token !== token) continue;
			wait.stop();
			this._waits.delete(key);
		}
	}

	public cancelAll(): void {
		for (const wait of this._waits.values()) wait.stop();
		this._waits.clear();
	}

	private _start(command: BrnTimeCommand<Token>, finish: (outcome: BrnTimeOutcome) => void): () => void {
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
				const running = command.element?.getAnimations() ?? [];
				void Promise.all(running.map((animation) => animation.finished)).then(
					() => {
						finish('completed');
					},
					() => {
						finish('interrupted');
					},
				);
				return () => undefined;
			}
		}
	}

	private _finish(key: object, outcome: BrnTimeOutcome): void {
		const wait = this._waits.get(key);
		if (wait === undefined) return;
		this._waits.delete(key);
		if (this._host.destroyRef.destroyed) return;
		this._host.zone.run(() => {
			this._host.finished(wait.token, outcome);
		});
	}
}
