import type { DestroyRef, NgZone } from '@angular/core';
import type { BrnMs } from '@spartan-ng/brain/core';

export type BrnTimeCommand<Token> =
	| { readonly type: 'after-frame'; readonly token: Token }
	| { readonly type: 'after-delay'; readonly delay: BrnMs; readonly token: Token }
	| { readonly type: 'after-animations'; readonly element: () => HTMLElement | null; readonly token: Token };

export interface BrnTimeExecutorHost<Token> {
	readonly destroyRef: DestroyRef;
	readonly zone: NgZone;
	finished(token: Token): void;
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
			this.cancel(() => true);
		});
	}

	public run(command: BrnTimeCommand<Token>): void {
		if (this._host.destroyRef.destroyed) return;
		const key = {};
		const finish = () => {
			this._finish(key);
		};
		const stop = this._host.zone.runOutsideAngular(() => this._start(command, key, finish));
		this._waits.set(key, { token: command.token, stop });
	}

	public cancel(matches: (token: Token) => boolean): void {
		for (const [key, wait] of this._waits) {
			if (!matches(wait.token)) continue;
			wait.stop();
			this._waits.delete(key);
		}
	}

	private _start(command: BrnTimeCommand<Token>, key: object, finish: () => void): () => void {
		switch (command.type) {
			case 'after-frame': {
				const frame = requestAnimationFrame(finish);
				return () => {
					cancelAnimationFrame(frame);
				};
			}
			case 'after-delay': {
				const timeout = setTimeout(finish, command.delay);
				return () => {
					clearTimeout(timeout);
				};
			}
			case 'after-animations': {
				this._awaitAnimations(command.element, key, finish);
				return () => undefined;
			}
		}
	}

	private _awaitAnimations(element: () => HTMLElement | null, key: object, finish: () => void): void {
		const running = element()?.getAnimations() ?? [];
		void Promise.all(running.map((animation) => animation.finished)).then(finish, () => {
			if (this._waits.has(key)) this._awaitAnimations(element, key, finish);
		});
	}

	private _finish(key: object): void {
		const wait = this._waits.get(key);
		if (wait === undefined) return;
		this._waits.delete(key);
		if (this._host.destroyRef.destroyed) return;
		this._host.zone.run(() => {
			this._host.finished(wait.token);
		});
	}
}
