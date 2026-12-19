import { assertInInjectionContext, inject } from '@angular/core';
import { BrnIds } from '@spartan-ng/brain/core';
import { Subject } from 'rxjs';
import {
	type BrnToastAddOptions,
	type BrnToastPromiseOptions,
	type BrnToastUpdateOptions,
	type BrnToastUpdater,
	brnToastLoadingOptions,
	brnToastResolveOptions,
} from './brn-toast-options';
import type { BrnToastSettlement } from './model/brn-toast-model';

export type BrnToastManagerAction<Data> =
	| { readonly kind: 'add'; readonly id: string; readonly options: BrnToastAddOptions<Data> }
	| { readonly kind: 'close'; readonly id: string | null }
	| {
			readonly kind: 'update';
			readonly id: string;
			readonly options: BrnToastUpdateOptions<Data> | BrnToastUpdater<Data>;
	  }
	| {
			readonly kind: 'settle';
			readonly id: string;
			readonly outcome: BrnToastSettlement;
			readonly options: BrnToastUpdateOptions<Data>;
	  };

export class BrnToastManager<Data = unknown> {
	public readonly actions = new Subject<BrnToastManagerAction<Data>>();

	constructor(private readonly _nextId: () => string) {}

	public add(options: BrnToastAddOptions<Data>): string {
		const id = options.id ?? this._nextId();
		this.actions.next({ kind: 'add', id, options });
		return id;
	}

	public close(id?: string): void {
		this.actions.next({ kind: 'close', id: id ?? null });
	}

	public update(id: string, options: BrnToastUpdateOptions<Data> | BrnToastUpdater<Data>): void {
		this.actions.next({ kind: 'update', id, options });
	}

	public promise<Value>(promise: Promise<Value>, options: BrnToastPromiseOptions<Value, Data>): Promise<Value> {
		const id = this.add({ ...brnToastLoadingOptions(options.loading), type: 'loading' });
		return promise.then(
			(value) => {
				this.actions.next({
					kind: 'settle',
					id,
					outcome: 'success',
					options: brnToastResolveOptions(options.success, value),
				});
				return value;
			},
			(error: unknown) => {
				this.actions.next({
					kind: 'settle',
					id,
					outcome: 'error',
					options: brnToastResolveOptions(options.error, error),
				});
				return Promise.reject(error);
			},
		);
	}
}

export function brnCreateToastManager<Data = unknown>(): BrnToastManager<Data> {
	assertInInjectionContext(brnCreateToastManager);
	const ids = inject(BrnIds);
	return new BrnToastManager<Data>(() => ids.next('brn-toast-'));
}
