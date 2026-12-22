import { type Signal, computed, isDevMode, signal } from '@angular/core';
import type { BrnHoverGlue } from './brn-popover-hover';
import type { BrnPopoverInline } from './brn-popover-inline';
import { brnPopoverActiveTrigger, brnPopoverAnchorTrigger } from './model/brn-popover-derived';
import {
	type BrnPopoverEvent,
	type BrnPopoverState,
	type BrnTriggerId,
	type BrnTriggerPress,
	toBrnTriggerId,
} from './model/brn-popover-model';
import type { BrnTriggerRenamedBy } from './model/brn-popover-trigger-cell';
import {
	type BrnTriggerRename,
	brnRemovedTriggerId,
	brnTriggerRenameOutcome,
} from './model/brn-popover-trigger-renames';

export interface BrnHandleTarget {
	readonly api: { readonly state: Signal<BrnPopoverState> };
	readonly hover: BrnHoverGlue;
	readonly parts: { readonly inline: BrnPopoverInline };
	readonly contentId: Signal<string>;
	send(event: BrnPopoverEvent, cause: Event | null): void;
}

export interface BrnHandleTrigger<Payload> {
	readonly element: HTMLElement;
	readonly disabled: () => boolean;
	readonly payload: () => Payload | undefined;
	readonly closeDelay: () => number;
	readonly press: () => BrnTriggerPress;
	readonly ownerRenamed: () => void;
	readonly registeredAs: () => BrnTriggerId | null;
}

export interface BrnHandleRegistration {
	readonly rename: (to: BrnTriggerId, by: BrnTriggerRenamedBy) => BrnHandleRegistration;
	readonly payloadChanged: () => void;
	readonly unregister: () => void;
}

interface BrnLoosePayloads<Payload> {
	readonly removed: { readonly id: BrnTriggerId; readonly payload: Payload | undefined } | null;
	readonly program: { readonly target: BrnHandleTarget; readonly payload: Payload } | null;
}

export class BrnPopoverHandle<Payload = unknown> {
	private readonly _triggers = signal<ReadonlyMap<BrnTriggerId, BrnHandleTrigger<Payload>>>(new Map());
	private readonly _attached = signal<readonly BrnHandleTarget[]>([]);
	private readonly _renames = new Map<BrnHandleTrigger<Payload>, BrnTriggerRename>();
	private _beforeRenames: ReadonlyMap<BrnTriggerId, BrnHandleTrigger<Payload>> | null = null;
	private _removals = 0;
	private readonly _loose = signal<BrnLoosePayloads<Payload>>({ removed: null, program: null });

	public readonly triggers = this._triggers.asReadonly();
	public readonly target = computed(() => this._attached().at(-1) ?? null);
	public readonly isOpen = computed(() => this.target()?.api.state().kind === 'open');
	private readonly _active = computed(() => {
		const target = this.target();
		return target === null ? null : brnPopoverActiveTrigger(target.api.state());
	});
	public readonly triggerId: Signal<string | null> = this._active;
	public readonly payload = computed(() => {
		const target = this.target();
		if (target === null) return null;
		const active = brnPopoverAnchorTrigger(target.api.state());
		const { removed, program } = this._loose();
		if (active === null) return program?.target === target ? program.payload : null;
		const entry = this._triggers().get(active);
		return (entry === undefined && removed?.id === active ? removed.payload : entry?.payload()) ?? null;
	});

	public open(triggerId: string | null): void {
		const target = this._targetFor('open');
		if (target === null) return;
		if (triggerId === null) {
			this._loose.update((loose) => ({ ...loose, program: null }));
			target.send({ type: 'program-open', trigger: null }, null);
			return;
		}
		const trigger = toBrnTriggerId(triggerId);
		if (!this._triggers().has(trigger)) {
			throw new Error(
				`BrnPopover: no trigger uses the id "${triggerId}". ` +
					'open(id) opens the popover from one of its own triggers. ' +
					'Fix: pass the `id` of a trigger of this popover, or call `open()` without one.',
			);
		}
		target.send({ type: 'program-open', trigger }, null);
	}

	public openWithPayload(payload: Payload): void {
		const target = this._targetFor('openWithPayload');
		if (target === null) return;
		this._loose.update((loose) => ({ ...loose, program: { target, payload } }));
		target.send({ type: 'program-open', trigger: null }, null);
	}

	public close(): void {
		this._targetFor('close')?.send({ type: 'program-close' }, null);
	}

	public attach(target: BrnHandleTarget): () => void {
		this._attached.update((attached) => [...attached, target]);
		return () => {
			this._attached.update((attached) => attached.filter((other) => other !== target));
		};
	}

	public registerTrigger(id: BrnTriggerId, trigger: BrnHandleTrigger<Payload>): BrnHandleRegistration {
		this._triggers.update((triggers) => new Map(triggers).set(id, trigger));
		this.target()?.send({ type: 'trigger-mounted', trigger: id }, null);
		return this._registration(id, trigger);
	}

	public ownerRenamed(): void {
		for (const trigger of [...this._triggers().values()]) trigger.ownerRenamed();
	}

	private _registration(id: BrnTriggerId, trigger: BrnHandleTrigger<Payload>): BrnHandleRegistration {
		return {
			rename: (to, by) => this._rename({ from: id, to, by }, trigger),
			payloadChanged: () => {
				if (this._triggers().get(id) === trigger) this.target()?.send({ type: 'payload-changed', trigger: id }, null);
			},
			unregister: () => {
				this._unregister(id, trigger);
			},
		};
	}

	private _rename(rename: BrnTriggerRename, trigger: BrnHandleTrigger<Payload>): BrnHandleRegistration {
		const { from, to } = rename;
		if (from === to) return this._registration(to, trigger);
		this._startBatch();
		this._renames.set(trigger, { ...rename, from: this._renames.get(trigger)?.from ?? from });
		this._triggers.update((triggers) => {
			const next = new Map(triggers);
			if (next.get(from) === trigger) next.delete(from);
			return next.set(to, trigger);
		});
		this.target()?.send({ type: 'trigger-mounted', trigger: to }, null);
		return this._registration(to, trigger);
	}

	private _startBatch(): void {
		if (this._beforeRenames !== null) return;
		this._beforeRenames = this._triggers();
		queueMicrotask(() => {
			this._reportRenames();
		});
	}

	private _reportRenames(): void {
		const active = this._active();
		const entry = active === null ? undefined : this._beforeRenames?.get(active);
		const rename = entry === undefined ? undefined : this._renames.get(entry);
		const ownRenames = [...this._renames.values()].filter(({ by }) => by === 'trigger').length;
		const ownChanges = ownRenames + this._removals;
		this._beforeRenames = null;
		this._renames.clear();
		this._removals = 0;
		if (active === null || rename === undefined) return;
		const registered = (id: BrnTriggerId): boolean => this._triggers().has(id);
		const holdsNewId = this._triggers().get(rename.to) === entry;
		const outcome = brnTriggerRenameOutcome({ active, rename, holdsNewId, ownChanges, registered });
		switch (outcome.kind) {
			case 'same': {
				return;
			}
			case 'renamed': {
				this.target()?.send({ type: 'trigger-renamed', from: active, to: outcome.to }, null);
				return;
			}
			case 'moved': {
				this.target()?.send({ type: 'trigger-recycled', trigger: active, kept: true }, null);
				return;
			}
			case 'gone': {
				this.target()?.send({ type: 'trigger-recycled', trigger: active, kept: false }, null);
				return;
			}
		}
	}

	private _unregister(id: BrnTriggerId, trigger: BrnHandleTrigger<Payload>): void {
		if (this._triggers().get(id) !== trigger) return;
		this._startBatch();
		this._removals++;
		const known = brnRemovedTriggerId(id, this._renames.get(trigger));
		this._loose.update((loose) => ({ ...loose, removed: { id: known, payload: trigger.payload() } }));
		this._triggers.update((triggers) => {
			const next = new Map(triggers);
			next.delete(id);
			return next;
		});
		this.target()?.send({ type: 'trigger-removed', trigger: known }, null);
	}

	private _targetFor(action: string): BrnHandleTarget | null {
		const target = this.target();
		if (target === null && isDevMode()) {
			console.warn(
				`BrnPopover: handle.${action}() was called while no popover uses this handle. ` +
					'The call does nothing until a popover takes the handle. ' +
					`Fix: give the handle to a popover with \`[handle]\` before calling \`${action}()\`.`,
			);
		}
		return target;
	}
}

export function createBrnPopoverHandle<Payload = unknown>(): BrnPopoverHandle<Payload> {
	return new BrnPopoverHandle<Payload>();
}
