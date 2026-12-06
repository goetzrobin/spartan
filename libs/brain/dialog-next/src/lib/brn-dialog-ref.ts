import { InjectionToken, type Signal, inject, signal } from '@angular/core';
import { type Observable, ReplaySubject } from 'rxjs';

export class BrnDialogRef<Result = unknown> {
	private readonly _open = signal(true);
	private readonly _closed = new ReplaySubject<Result | undefined>(1);
	private _result: Result | undefined;
	private _finished = false;

	public readonly open: Signal<boolean> = this._open.asReadonly();
	public readonly closed$: Observable<Result | undefined> = this._closed.asObservable();

	public close(result?: Result): void {
		if (!this._open()) return;
		this._result = result;
		this._open.set(false);
	}

	public finish(): void {
		if (this._finished) return;
		this._finished = true;
		this._open.set(false);
		this._closed.next(this._result);
		this._closed.complete();
	}
}

export type BrnDialogContext<Context> = Context & { close: (result?: unknown) => void };

export const BRN_DIALOG_CONTEXT = new InjectionToken<BrnDialogContext<unknown>>('BrnDialogContext');

export function injectBrnDialogContext<Context = unknown>(): BrnDialogContext<Context> {
	return inject(BRN_DIALOG_CONTEXT) as BrnDialogContext<Context>;
}

export function injectBrnDialogRef<Result = unknown>(): BrnDialogRef<Result> {
	return inject(BrnDialogRef) as BrnDialogRef<Result>;
}
