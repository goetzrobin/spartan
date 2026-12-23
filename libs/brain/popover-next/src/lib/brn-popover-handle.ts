import { type Signal, computed, isDevMode, signal, untracked } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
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
import { brnSameHolders, brnTriggerHolders } from './model/brn-popover-registry-list';
import {
	type BrnRegistryCommand,
	type BrnRegistryEvent,
	type BrnRegistryNews,
	type BrnRegistryState,
	brnInitialRegistry,
	brnRegistryIds,
	nextBrnRegistry,
} from './model/brn-popover-registry-model';
import type { BrnPopupPlace } from './model/brn-popover-rename-report';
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

type Entry<Payload> = BrnHandleTrigger<Payload>;

export class BrnPopoverHandle<Payload = unknown> {
	private readonly _registry = brnProgram<
		BrnRegistryState<Entry<Payload>, Payload>,
		BrnRegistryEvent<Entry<Payload>, Payload>,
		BrnRegistryCommand,
		BrnRegistryNews
	>({
		initial: brnInitialRegistry(),
		update: (state, event) => nextBrnRegistry(state, event, untracked(this._place)),
		run: ({ type }) => {
			switch (type) {
				case 'end-update-in-microtask': {
					queueMicrotask(() => {
						this._send({ type: 'update-ended' });
					});
				}
			}
		},
	});
	private readonly _triggers = computed(() => brnTriggerHolders(this._registry.state().registered), {
		equal: brnSameHolders,
	});
	private readonly _attached = signal<readonly BrnHandleTarget[]>([]);
	/** What `openWithPayload` gave, for the popover it opened. */
	private readonly _opened = signal<{ readonly target: BrnHandleTarget; readonly payload: Payload } | null>(null);

	public readonly triggers = this._triggers;
	public readonly target = computed(() => this._attached().at(-1) ?? null);
	public readonly isOpen = computed(() => this.target()?.api.state().kind === 'open');
	private readonly _active = computed(() => {
		const target = this.target();
		return target === null ? null : brnPopoverActiveTrigger(target.api.state());
	});
	private readonly _place = computed((): BrnPopupPlace | null => {
		const target = this.target();
		const id = target === null ? null : brnPopoverAnchorTrigger(target.api.state());
		return id === null ? null : { id, owned: this._active() !== null };
	});
	public readonly triggerId: Signal<string | null> = this._active;
	public readonly payload = computed(() => {
		const target = this.target();
		if (target === null) return null;
		const place = this._place();
		const opened = this._opened();
		if (place === null) return opened?.target === target ? opened.payload : null;
		const entry = this._triggers().get(place.id);
		const { removed } = this._registry.state();
		return (entry === undefined && removed?.id === place.id ? removed.payload : entry?.payload()) ?? null;
	});

	public open(triggerId: string | null): void {
		const target = this._targetFor('open');
		if (target === null) return;
		if (triggerId === null) {
			this._opened.set(null);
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
		this._opened.set({ target, payload });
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
		this._send({ type: 'registered', trigger, id });
		return this._registration(trigger);
	}

	/**
	 * Tells the popover that the owner of the triggers gave them new ids. Call it once the owner has its
	 * new name: every trigger reads its new id in this call. With `triggerRenamed="close"` the popup
	 * closes if the id of its trigger changes.
	 *
	 * `newId` gives the new id for each id the owner gave before, and any other id as it is. The popover
	 * asks it for ids that no trigger holds now, of a row that is out of the list for example. If `newId`
	 * throws, no id has changed, and the next call has to start from the same old ids. If a trigger throws,
	 * the popover keeps all old ids.
	 *
	 * If two triggers have one id after the call, the trigger of the open or closing popup holds it, else
	 * one whose id changed. Another one whose id changed waits until that one leaves it.
	 *
	 * If the trigger of an open popup is gone, the popup keeps the old id when a trigger has the new one,
	 * so another id does not move it to that trigger.
	 *
	 * The id that the trigger of the popup takes in this call wins over `newId`. If that trigger changed
	 * its own id and has not registered it yet, the change counts as the owner's.
	 */
	public ownerRenamed(newId: (id: BrnTriggerId) => BrnTriggerId): void {
		const registry = untracked(this._registry.state);
		const newIds = new Map(brnRegistryIds(registry, untracked(this._place)).map((id) => [id, newId(id)]));
		for (const { trigger } of registry.registered) trigger.ownerRenamed();
		const ids = new Map(registry.registered.map(({ id, trigger }) => [trigger, trigger.registeredAs() ?? id]));
		this._send({ type: 'owner-renamed', ids, newIds });
	}

	private _send(event: BrnRegistryEvent<Entry<Payload>, Payload>): void {
		const outcome = this._registry.send(event);
		if (outcome.kind !== 'stepped') return;
		for (const news of outcome.result) this.target()?.send(news, null);
	}

	private _registration(trigger: Entry<Payload>): BrnHandleRegistration {
		const registration: BrnHandleRegistration = {
			rename: (id, by) => {
				switch (by) {
					case 'trigger': {
						this._send({ type: 'renamed', trigger, id });
						return registration;
					}
					case 'owner': {
						return registration;
					}
				}
			},
			payloadChanged: () => {
				const held = [...this._triggers()].find(([, holder]) => holder === trigger);
				if (held !== undefined) this.target()?.send({ type: 'payload-changed', trigger: held[0] }, null);
			},
			unregister: () => {
				this._send({ type: 'removed', trigger, payload: trigger.payload() });
			},
		};
		return registration;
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
