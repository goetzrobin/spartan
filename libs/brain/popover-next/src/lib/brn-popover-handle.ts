import { type Signal, computed, isDevMode, linkedSignal, signal } from '@angular/core';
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

export interface BrnHandleTrigger<Payload> {
	readonly element: HTMLElement;
	readonly disabled: () => boolean;
	readonly payload: () => Payload | undefined;
}

export class BrnPopoverHandle<Payload = unknown> {
	private readonly _triggers = signal<ReadonlyMap<BrnTriggerId, BrnHandleTrigger<Payload>>>(new Map());
	private readonly _attached = signal<readonly BrnHandleTarget[]>([]);

	public readonly triggers = this._triggers.asReadonly();
	public readonly target = computed(() => this._attached().at(-1) ?? null);
	public readonly isOpen = computed(() => this.target()?.api.state().kind === 'open');
	private readonly _active = computed(() => {
		const target = this.target();
		return target === null ? null : brnPopoverActiveTrigger(target.api.state());
	});
	public readonly triggerId: Signal<string | null> = this._active;
	private readonly _activeEntry = computed(() => {
		const active = this._active();
		const entry = active === null ? undefined : this._triggers().get(active);
		return entry === undefined ? null : { payload: entry.payload() ?? null };
	});
	public readonly payload: Signal<Payload | null> = linkedSignal<{ payload: Payload | null } | null, Payload | null>({
		source: this._activeEntry,
		computation: (shown, previous) => (shown === null ? (previous?.value ?? null) : shown.payload),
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

	public registerTrigger(id: BrnTriggerId, trigger: BrnHandleTrigger<Payload>): () => void {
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

export function createBrnPopoverHandle<Payload = unknown>(): BrnPopoverHandle<Payload> {
	return new BrnPopoverHandle<Payload>();
}
