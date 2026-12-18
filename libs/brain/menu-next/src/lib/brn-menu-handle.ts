import { computed, isDevMode } from '@angular/core';
import { brnProgram } from '@spartan-ng/brain/core';
import { BrnPopoverHandle } from '@spartan-ng/brain/popover-next';
import type { BrnMenuStore } from './brn-menu-store';
import {
	type BrnMenuHandleEvent,
	type BrnMenuHandleOpening,
	type BrnMenuHandleState,
	brnInitialMenuHandle,
	brnMenuHandleRoot,
	brnMenuHandleVerdict,
	nextBrnMenuHandle,
} from './model/brn-menu-handle';

function detachedMessage(action: string): string {
	return (
		`BrnMenu: handle.${action}() was called while no root using this handle is mounted. ` +
		'The call does nothing until a menu takes the handle. ' +
		`Fix: give the handle to a menu with \`[handle]\` before calling \`${action}()\`.`
	);
}

function unknownTriggerMessage(triggerId: string): string {
	return (
		`BrnMenu: handle.open() was called with the trigger id "${triggerId}", but no matching trigger is registered. ` +
		'open(id) opens the menu from one of the triggers that use its handle. ' +
		'Fix: pass the `id` of a trigger that has this handle, or call `open()` without one.'
	);
}

function nothingToPositionMessage(action: string): string {
	return (
		`BrnMenu: handle.${action}() was called while the menu has no trigger and no anchor. ` +
		'A menu positions its popup against a trigger or an anchor. ' +
		'Fix: give a trigger the handle, or set `anchor` on the menu.'
	);
}

export class BrnMenuHandle<Payload = unknown> {
	public readonly popover = new BrnPopoverHandle<Payload>();
	private readonly _roots = brnProgram<BrnMenuHandleState<BrnMenuStore>, BrnMenuHandleEvent<BrnMenuStore>, never, null>(
		{
			initial: brnInitialMenuHandle(),
			update: nextBrnMenuHandle,
			run: () => undefined,
		},
	);

	public readonly store = computed(() => brnMenuHandleRoot(this._roots.state()));
	public readonly isOpen = this.popover.isOpen;
	public readonly triggerId = this.popover.triggerId;
	public readonly payload = this.popover.payload;

	public open(triggerId: string | null = null): void {
		const opening: BrnMenuHandleOpening =
			triggerId === null
				? this._unowned()
				: { kind: 'by-trigger', known: [...this.popover.triggers().keys()].some((id) => id === triggerId) };
		if (this._allows('open', opening, triggerId)) this.popover.open(triggerId);
	}

	public openWithPayload(payload: Payload): void {
		if (this._allows('openWithPayload', this._unowned(), null)) this.popover.openWithPayload(payload);
	}

	public close(): void {
		if (this.store() === null) {
			if (isDevMode()) console.warn(detachedMessage('close'));
			return;
		}
		this.popover.close();
	}

	public attach(store: BrnMenuStore): () => void {
		this._roots.send({ type: 'root-attached', root: store });
		return () => {
			this._roots.send({ type: 'root-detached', root: store });
		};
	}

	private _unowned(): BrnMenuHandleOpening {
		const anchored = this.store()?.popover.anchor() != null;
		return { kind: 'unowned', positioned: anchored || this.popover.triggers().size > 0 };
	}

	private _allows(action: string, opening: BrnMenuHandleOpening, triggerId: string | null): boolean {
		switch (brnMenuHandleVerdict(this._roots.state(), opening)) {
			case 'open': {
				return true;
			}
			case 'ignore': {
				if (isDevMode()) console.warn(detachedMessage(action));
				return false;
			}
			case 'unknown-trigger': {
				throw new Error(unknownTriggerMessage(triggerId ?? ''));
			}
			case 'nothing-to-position': {
				if (isDevMode()) throw new Error(nothingToPositionMessage(action));
				return true;
			}
		}
	}
}

export function createBrnMenuHandle<Payload = unknown>(): BrnMenuHandle<Payload> {
	return new BrnMenuHandle<Payload>();
}
