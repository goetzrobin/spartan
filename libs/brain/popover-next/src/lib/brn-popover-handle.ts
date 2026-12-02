import { type Signal, computed, isDevMode, signal } from '@angular/core';
import type { BrnHoverGlue } from './brn-popover-hover';
import { brnPopoverActiveTrigger } from './model/brn-popover-derived';
import {
	type BrnPopoverEvent,
	type BrnPopoverState,
	type BrnTriggerId,
	toBrnTriggerId,
} from './model/brn-popover-model';

export interface BrnHandleTarget {
	readonly api: { readonly state: Signal<BrnPopoverState> };
	readonly hover: BrnHoverGlue;
	readonly contentId: Signal<string>;
	send(event: BrnPopoverEvent): void;
}

export interface BrnHandleTrigger {
	readonly element: HTMLElement;
	readonly disabled: () => boolean;
}

export class BrnPopoverHandle {
	private readonly _triggers = signal<ReadonlyMap<BrnTriggerId, BrnHandleTrigger>>(new Map());
	private readonly _attached = signal<readonly BrnHandleTarget[]>([]);

	public readonly triggers = this._triggers.asReadonly();
	public readonly target = computed(() => this._attached().at(-1) ?? null);
	public readonly isOpen = computed(() => this.target()?.api.state().kind === 'open');
	public readonly triggerId: Signal<string | null> = computed(() => {
		const target = this.target();
		return target === null ? null : brnPopoverActiveTrigger(target.api.state());
	});

	public open(triggerId: string): void {
		const target = this._targetFor('open');
		if (target === null) return;
		const trigger = toBrnTriggerId(triggerId);
		if (!this._triggers().has(trigger)) throw new Error(`BrnPopover: no trigger uses the id "${triggerId}".`);
		target.send({ type: 'program-open', trigger });
	}

	public close(): void {
		this._targetFor('close')?.send({ type: 'program-close' });
	}

	public attach(target: BrnHandleTarget): () => void {
		this._attached.update((attached) => [...attached, target]);
		return () => {
			this._attached.update((attached) => attached.filter((other) => other !== target));
		};
	}

	public registerTrigger(id: BrnTriggerId, trigger: BrnHandleTrigger): () => void {
		if (this._triggers().has(id)) throw new Error(`BrnPopover: two triggers use the id "${id}".`);
		this._triggers.update((triggers) => new Map(triggers).set(id, trigger));
		return () => {
			this._triggers.update((triggers) => {
				const next = new Map(triggers);
				next.delete(id);
				return next;
			});
			this.target()?.send({ type: 'trigger-removed', trigger: id });
		};
	}

	private _targetFor(action: string): BrnHandleTarget | null {
		const target = this.target();
		if (target === null && isDevMode()) {
			console.warn(`BrnPopover: handle.${action}() was called while no popover uses this handle.`);
		}
		return target;
	}
}

export function createBrnPopoverHandle(): BrnPopoverHandle {
	return new BrnPopoverHandle();
}
