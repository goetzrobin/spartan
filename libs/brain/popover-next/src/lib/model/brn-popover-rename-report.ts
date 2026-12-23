import type { BrnPopoverEvent, BrnTriggerId } from './brn-popover-model';

/** What changed in an update so far, and the triggers that held an id at its start. */
export interface BrnTriggerUpdate<Trigger> {
	/** By the id the popover knows them by: the owner's renames of the update are told already. */
	readonly known: ReadonlyMap<BrnTriggerId, Trigger>;
	readonly atStart: ReadonlyMap<BrnTriggerId, Trigger>;
	/** The new id of each trigger that renamed itself. */
	readonly renames: ReadonlyMap<Trigger, BrnTriggerId>;
	/** How many holders were removed. */
	readonly removals: number;
}

/** The id the open or closing popup is at, and whether it is open from the trigger with it. */
export interface BrnPopupPlace {
	readonly id: BrnTriggerId;
	readonly owned: boolean;
}

export interface BrnEndOfUpdate<Trigger> {
	readonly update: BrnTriggerUpdate<Trigger>;
	readonly holders: ReadonlyMap<BrnTriggerId, Trigger>;
	readonly popup: BrnPopupPlace;
}

export function brnUpdateChanges<Trigger>({ renames, removals }: BrnTriggerUpdate<Trigger>): number {
	return renames.size + removals;
}

/**
 * What the popover hears at the end of an update. One element changing its own id is a rename. Many
 * changing at once is a list reusing elements: the popup then stays with its row's id, wherever that id
 * is now. If the popup's trigger has the id again that it had before the owner renamed it, the popup
 * stays with it. A new trigger does not count as a change, so if the owner renamed the popup's trigger,
 * a new one with that id does not turn its own rename into a list.
 */
export function brnRenameReport<Trigger>(end: BrnEndOfUpdate<Trigger>): BrnPopoverEvent | null {
	const { update, holders, popup } = end;
	const changes = brnUpdateChanges(update);
	const trigger = update.known.get(popup.id);
	const to = trigger === undefined ? undefined : update.renames.get(trigger);
	if (to === undefined || to === popup.id) return null;
	const renamed: BrnPopoverEvent = { type: 'trigger-renamed', from: popup.id, to };
	if (update.atStart.get(to) === trigger && holders.get(to) === trigger) return renamed;
	if (!popup.owned) return null;
	const byOwner = update.atStart.get(popup.id) !== trigger;
	if (changes === 1 && byOwner) return renamed;
	if (holders.has(popup.id)) return { type: 'trigger-recycled', trigger: popup.id, kept: true };
	return changes === 1 ? renamed : { type: 'trigger-recycled', trigger: popup.id, kept: false };
}
