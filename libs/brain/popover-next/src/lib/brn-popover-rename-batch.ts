import type { BrnPopoverEvent, BrnTriggerId } from './model/brn-popover-model';

/** The triggers as they were at the start of an update. */
export interface BrnRenameBatch<Trigger> {
	/** By the id the popover knows them by: the owner's renames of the update are told already. */
	readonly known: ReadonlyMap<BrnTriggerId, Trigger>;
	readonly atStart: ReadonlyMap<BrnTriggerId, Trigger>;
}

export interface BrnEndOfUpdate<Trigger> {
	readonly batch: BrnRenameBatch<Trigger>;
	/** The new id of each trigger that renamed itself. */
	readonly renames: ReadonlyMap<Trigger, BrnTriggerId>;
	readonly changes: number;
	readonly holders: ReadonlyMap<BrnTriggerId, Trigger>;
	/** The id the popup is at, and whether it is open from the trigger with it. */
	readonly popup: { readonly id: BrnTriggerId; readonly owned: boolean };
}

/**
 * What the popover hears at the end of an update. One element changing its own id is a rename. Many
 * changing at once is a list reusing elements: the popup then stays with its row's id, wherever that id
 * is now. A trigger that has the id again that it had before the owner renamed it has not changed.
 */
export function brnRenameReport<Trigger>(end: BrnEndOfUpdate<Trigger>): BrnPopoverEvent | null {
	const { batch, renames, changes, holders, popup } = end;
	const trigger = batch.known.get(popup.id);
	const to = trigger === undefined ? undefined : renames.get(trigger);
	if (to === undefined || to === popup.id) return null;
	const renamed: BrnPopoverEvent = { type: 'trigger-renamed', from: popup.id, to };
	if (batch.atStart.get(to) === trigger && holders.get(to) === trigger) return renamed;
	if (!popup.owned) return null;
	if (holders.has(popup.id)) return { type: 'trigger-recycled', trigger: popup.id, kept: true };
	return changes === 1 ? renamed : { type: 'trigger-recycled', trigger: popup.id, kept: false };
}
