import type { DestroyRef, NgZone } from '@angular/core';
import { type BrnPx, type BrnTimeCommand, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { brnToastNaturalHeight } from './brn-toast-swipe-dom';
import type { BrnToastCloseObservation } from './model/brn-toast-focus';
import type { BrnToastCommand, BrnToastDerive, BrnToastDerivedUpdate } from './model/brn-toast-model';

export interface BrnToastRunnerHost<Data> {
	readonly destroyRef: DestroyRef;
	readonly zone: NgZone;
	elapsed(token: number): void;
	entered(id: string): void;
	measured(id: string, height: BrnPx): void;
	exited(id: string): void;
	derived(id: string, basis: number, derive: BrnToastDerive<Data>, update: BrnToastDerivedUpdate<Data>): void;
	rootElement(id: string): HTMLElement | null;
	viewportElement(): HTMLElement | null;
	activeElement(): Element | null;
	restoreFocus(): boolean;
	noCandidateLeft(): void;
	closeObserved(observation: BrnToastCloseObservation, closed: string | null, candidates: readonly string[]): void;
}

function focusVisible(element: Element | null): boolean {
	return element?.matches(':focus-visible') ?? false;
}

export class BrnToastRunner<Data> {
	private readonly _timers: BrnTimeExecutor<BrnTimeCommand<number>>;
	private readonly _enters: BrnTimeExecutor<BrnTimeCommand<string>>;
	private readonly _exitFrames: BrnTimeExecutor<BrnTimeCommand<string>>;
	private readonly _exitAnimations: BrnTimeExecutor<BrnTimeCommand<string>>;

	constructor(private readonly _host: BrnToastRunnerHost<Data>) {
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

	public run(command: BrnToastCommand<Data>): void {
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
				this._manageFocus(command.closed, command.candidates);
				return;
			}
			case 'focus-toast': {
				this._focusToast(command.id);
				return;
			}
			case 'restore-origin': {
				this._host.restoreFocus();
				return;
			}
			case 'derive-update': {
				this._host.derived(command.id, command.toast.updateKey, command.derive, command.derive(command.toast));
				return;
			}
			case 'await-enter': {
				this._enters.run({ type: 'after-frame', token: command.id });
				return;
			}
			case 'measure-toast': {
				const element = this._host.rootElement(command.id);
				if (element !== null) this._host.measured(command.id, brnToastNaturalHeight(element));
				return;
			}
			case 'await-exit': {
				this._exitFrames.run({ type: 'after-frame', token: command.id });
				return;
			}
		}
	}

	private _focusToast(id: string): void {
		const element = this._host.rootElement(id);
		if (element === null) this._host.noCandidateLeft();
		else element.focus();
	}

	private _manageFocus(closed: string | null, candidates: readonly string[]): void {
		const viewport = this._host.viewportElement();
		const active = this._host.activeElement();
		this._host.closeObserved(this._observe(viewport, active, closed), closed, candidates);
	}

	private _observe(
		viewport: HTMLElement | null,
		active: Element | null,
		closed: string | null,
	): BrnToastCloseObservation {
		if (!(viewport?.contains(active) ?? false)) return { kind: 'focus-elsewhere' };
		if (focusVisible(active)) return { kind: 'visible-focus' };
		const closing = closed === null ? viewport : this._host.rootElement(closed);
		return (closing?.contains(active) ?? false)
			? { kind: 'pointer-focus-in-closing' }
			: { kind: 'pointer-focus-in-other' };
	}

	public focusNext(closed: string | null, candidates: readonly string[]): void {
		const next =
			closed === null ? null : candidates.map((id) => this._host.rootElement(id)).find((element) => element !== null);
		if (next === null || next === undefined) this._host.noCandidateLeft();
		else next.focus();
	}
}
