import { type Signal, computed, isDevMode, signal } from '@angular/core';
import type { BrnHoverGlue } from './brn-popover-hover';
import type { BrnPopoverInline } from './brn-popover-inline';
import {
	type BrnRegisteredTrigger,
	brnHoldersAfterOwner,
	brnRenamedKeys,
	brnTriggerHolders,
	brnWithFreeIds,
	brnWithOwnerId,
	brnWithRenamedTrigger,
	brnWithTrigger,
	brnWithoutTrigger,
} from './brn-popover-registered-triggers';
import { brnPopoverActiveTrigger, brnPopoverAnchorTrigger } from './model/brn-popover-derived';
import {
	type BrnPopoverEvent,
	type BrnPopoverState,
	type BrnTriggerId,
	type BrnTriggerPress,
	toBrnTriggerId,
} from './model/brn-popover-model';
import type { BrnTriggerRenamedBy } from './model/brn-popover-trigger-cell';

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
	/** Every registered trigger, also one whose id another trigger took. */
	private readonly _registered = signal<readonly BrnRegisteredTrigger<BrnHandleTrigger<Payload>>[]>([]);
	private readonly _triggers = computed(() => brnTriggerHolders(this._registered()));
	private readonly _attached = signal<readonly BrnHandleTarget[]>([]);
	private readonly _renames = new Map<BrnHandleTrigger<Payload>, BrnTriggerId>();
	private _beforeRenames: ReadonlyMap<BrnTriggerId, BrnHandleTrigger<Payload>> | null = null;
	private _removals = 0;
	private readonly _loose = signal<BrnLoosePayloads<Payload>>({ removed: null, program: null });

	public readonly triggers = this._triggers;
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
		this._registered.update((registered) => brnWithTrigger(registered, id, trigger));
		this.target()?.send({ type: 'trigger-mounted', trigger: id }, null);
		return this._registration(id, trigger);
	}

	/**
	 * Tells the popover that the owner of the triggers gave them new ids. Call it once the owner has its
	 * new name: every trigger reads its new id in this call. With `triggerRenamed="close"` the popup
	 * closes if the id of its trigger changes.
	 *
	 * `newId` gives the new id for each id the owner gave before, and any other id as it is. The popover
	 * asks it for ids that no trigger holds now, of a row that is out of the list for example. If `newId`
	 * throws, no id has changed, and the next call has to start from the same old ids.
	 *
	 * If two triggers have one id after the call, the trigger of the open or closing popup holds it, else
	 * one whose id changed. One that got the id of the popup's trigger waits until that one leaves it.
	 *
	 * If the trigger of an open popup is gone, the popup keeps the old id when a trigger has the new one,
	 * so a rename does not move it to that trigger.
	 *
	 * The id that the trigger of the popup takes in this call wins over `newId`. If that trigger changed
	 * its own id and has not registered it yet, the change counts as the owner's.
	 */
	public ownerRenamed(newId: (id: BrnTriggerId) => BrnTriggerId): void {
		const target = this.target();
		const before = this._registered();
		const holdersBefore = this._triggers();
		const known = target === null ? null : brnPopoverAnchorTrigger(target.api.state());
		const expected = known === null ? null : newId(known);
		const open = known === null ? undefined : holdersBefore.get(known);
		const pending = known === null ? undefined : this._beforeRenames?.get(known);
		const batch = this._beforeRenames === null ? null : brnRenamedKeys(this._beforeRenames, newId);
		const removed = this._loose().removed;
		const loose = removed === null ? null : { ...removed, id: newId(removed.id) };

		for (const each of before) each.trigger.ownerRenamed();
		const inUse = open === undefined && this._registered().some(({ id }) => id === expected);
		const to = open?.registeredAs() ?? (inUse ? known : expected);
		const remembered = open === undefined ? to : null;
		this._registered.update((renamed) => brnHoldersAfterOwner({ before, renamed, open, remembered }));
		if (!inUse || removed?.id !== known) {
			this._loose.update((now) => (now.removed === removed ? { ...now, removed: loose } : now));
		}
		if (batch !== null) {
			this._beforeRenames = to === null || pending === undefined ? batch : new Map(batch).set(to, pending);
		}
		if (known !== null && to !== null && to !== known) {
			target?.send({ type: 'trigger-renamed', from: known, to }, null);
		}
		this._tellNewHolders(holdersBefore);
	}

	private _tellNewHolders(before: ReadonlyMap<BrnTriggerId, BrnHandleTrigger<Payload>>): void {
		for (const [id, trigger] of this._triggers()) {
			if (before.get(id) !== trigger) this.target()?.send({ type: 'trigger-mounted', trigger: id }, null);
		}
	}

	private _registration(id: BrnTriggerId, trigger: BrnHandleTrigger<Payload>): BrnHandleRegistration {
		return {
			rename: (to, by) => {
				switch (by) {
					case 'trigger': {
						this._noteOwnRename(id, to, trigger);
						return this._rename(id, to, trigger);
					}
					case 'owner': {
						if (this._renames.has(trigger)) this._renames.set(trigger, to);
						this._registered.update((registered) => brnWithOwnerId(registered, to, trigger));
						return this._registration(to, trigger);
					}
				}
			},
			payloadChanged: () => {
				if (this._triggers().get(id) === trigger) this.target()?.send({ type: 'payload-changed', trigger: id }, null);
			},
			unregister: () => {
				this._unregister(id, trigger);
			},
		};
	}

	private _rename(from: BrnTriggerId, to: BrnTriggerId, trigger: BrnHandleTrigger<Payload>): BrnHandleRegistration {
		if (from === to) return this._registration(to, trigger);
		this._registered.update((registered) => brnWithRenamedTrigger(registered, to, trigger));
		this.target()?.send({ type: 'trigger-mounted', trigger: to }, null);
		return this._registration(to, trigger);
	}

	private _noteOwnRename(from: BrnTriggerId, to: BrnTriggerId, trigger: BrnHandleTrigger<Payload>): void {
		if (from === to) return;
		this._startBatch(this._triggers());
		this._renames.set(trigger, to);
	}

	private _startBatch(before: ReadonlyMap<BrnTriggerId, BrnHandleTrigger<Payload>>): void {
		if (this._beforeRenames !== null) return;
		this._beforeRenames = before;
		queueMicrotask(() => {
			const alone = this._renames.size + this._removals === 1;
			if (!alone) this._giveFreeIds();
			this._reportRenames();
			if (alone) this._giveFreeIds();
		});
	}

	/** After a lone rename the popup has gone with its trigger. After several it stays with the id. */
	private _giveFreeIds(): void {
		const before = this._triggers();
		this._registered.update(brnWithFreeIds);
		this._tellNewHolders(before);
	}

	/**
	 * One element changing its own id is a rename. Many changing at once is a list reusing elements:
	 * the popup then stays with its row's id, wherever that id is now.
	 */
	private _reportRenames(): void {
		const active = this._active();
		const entry = active === null ? undefined : this._beforeRenames?.get(active);
		const to = entry === undefined ? undefined : this._renames.get(entry);
		const changes = this._renames.size + this._removals;
		this._beforeRenames = null;
		this._renames.clear();
		this._removals = 0;
		if (active === null || to === undefined || to === active) return;
		if (this._triggers().has(active)) {
			this.target()?.send({ type: 'trigger-recycled', trigger: active, kept: true }, null);
		} else if (changes === 1) {
			this.target()?.send({ type: 'trigger-renamed', from: active, to }, null);
		} else {
			this.target()?.send({ type: 'trigger-recycled', trigger: active, kept: false }, null);
		}
	}

	private _unregister(id: BrnTriggerId, trigger: BrnHandleTrigger<Payload>): void {
		const before = this._triggers();
		this._registered.update((registered) => brnWithoutTrigger(registered, trigger));
		if (before.get(id) !== trigger) return;
		if (this._triggers().has(id)) {
			this.target()?.send({ type: 'trigger-replaced', trigger: id }, null);
			return;
		}
		this._startBatch(before);
		this._removals++;
		this._loose.update((loose) => ({ ...loose, removed: { id, payload: trigger.payload() } }));
		this.target()?.send({ type: 'trigger-removed', trigger: id }, null);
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
