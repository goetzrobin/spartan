import { InjectionToken, type Signal, computed, inject } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { type Observable, ReplaySubject } from 'rxjs';
import {
	type BrnDialogRefCommand,
	type BrnDialogRefEvent,
	type BrnDialogRefState,
	brnDialogRefIsOpen,
	brnDialogRefOpened,
	nextBrnDialogRefState,
} from './model/brn-dialog-ref-model';

export class BrnDialogRef<Result = unknown> {
	private readonly _closed = new ReplaySubject<Result | undefined>(1);
	private readonly _program = brnProgram<
		BrnDialogRefState<Result>,
		BrnDialogRefEvent<Result>,
		BrnDialogRefCommand<Result>,
		null
	>({
		initial: brnDialogRefOpened(),
		update: (state, event) => nextBrnDialogRefState(state, event),
		run: (command) => {
			this._closed.next(command.result);
			this._closed.complete();
		},
	});

	public readonly open: Signal<boolean> = computed(() => brnDialogRefIsOpen(this._program.state()));
	public readonly closed$: Observable<Result | undefined> = this._closed.asObservable();

	public close(result?: Result): void {
		this._program.send({ type: 'program-close', result });
	}

	public finish(): void {
		this._program.send({ type: 'program-finish' });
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
