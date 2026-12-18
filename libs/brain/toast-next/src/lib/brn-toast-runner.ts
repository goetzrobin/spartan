import type { DestroyRef, NgZone } from '@angular/core';
import { type BrnTimeCommand, BrnTimeExecutor } from '@spartan-ng/brain/core';
import type { BrnToastCommand, BrnToastEntry } from './model/brn-toast-model';

export interface BrnToastRunnerHost {
	readonly destroyRef: DestroyRef;
	readonly zone: NgZone;
	elapsed(token: number): void;
	entered(id: string): void;
	exited(id: string): void;
	toasts(): readonly BrnToastEntry<unknown>[];
	rootElement(id: string): HTMLElement | null;
	viewportElement(): HTMLElement | null;
	activeElement(): Element | null;
	restoreFocus(): boolean;
}

function focusVisible(element: Element | null): boolean {
	return element?.matches(':focus-visible') ?? false;
}

export class BrnToastRunner {
	private readonly _timers: BrnTimeExecutor<BrnTimeCommand<number>>;
	private readonly _enters: BrnTimeExecutor<BrnTimeCommand<string>>;
	private readonly _exitFrames: BrnTimeExecutor<BrnTimeCommand<string>>;
	private readonly _exitAnimations: BrnTimeExecutor<BrnTimeCommand<string>>;

	constructor(private readonly _host: BrnToastRunnerHost) {
		const base = { destroyRef: _host.destroyRef, zone: _host.zone };
		this._timers = new BrnTimeExecutor({
			...base,
			finished: (ended) => {
				_host.elapsed(ended.token);
			},
		});
		this._enters = new BrnTimeExecutor({
			...base,
			finished: (ended) => {
				_host.entered(ended.token);
			},
		});
		this._exitAnimations = new BrnTimeExecutor({
			...base,
			finished: (ended) => {
				_host.exited(ended.token);
			},
		});
		this._exitFrames = new BrnTimeExecutor({
			...base,
			finished: (ended) => {
				this._exitAnimations.run({
					type: 'after-animations',
					element: _host.rootElement(ended.token),
					token: ended.token,
				});
			},
		});
	}

	public run(command: BrnToastCommand): void {
		switch (command.type) {
			case 'start-timer': {
				this._timers.run({ type: 'after-delay', delay: command.delay, token: command.token });
				return;
			}
			case 'cancel-timer': {
				this._timers.cancel(command.token);
				return;
			}
			case 'notify': {
				command.callback();
				return;
			}
			case 'manage-focus': {
				this._manageFocus(command.closed);
				return;
			}
			case 'await-enter': {
				this._enters.run({ type: 'after-frame', token: command.id });
				return;
			}
			case 'await-exit': {
				this._exitFrames.run({ type: 'after-frame', token: command.id });
				return;
			}
		}
	}

	private _manageFocus(closed: string | null): void {
		const viewport = this._host.viewportElement();
		const active = this._host.activeElement();
		if (viewport === null || !viewport.contains(active) || !focusVisible(active)) return;
		if (closed === null) {
			this._host.restoreFocus();
			return;
		}
		const toasts = this._host.toasts();
		const index = toasts.findIndex((toast) => toast.id === closed);
		const focusable = (toast: BrnToastEntry<unknown>): HTMLElement | null => {
			const element = toast.phase === 'ending' ? null : this._host.rootElement(toast.id);
			return element !== null && !element.inert ? element : null;
		};
		const after = toasts.slice(index + 1).map(focusable);
		const before = toasts.slice(0, Math.max(index, 0)).map(focusable).reverse();
		const next = [...after, ...before].find((element) => element !== null) ?? null;
		if (next === null) this._host.restoreFocus();
		else next.focus();
	}
}
