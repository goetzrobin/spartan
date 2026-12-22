import type { BrnTriggerId } from './model/brn-popover-model';

export interface BrnRegisteredTrigger<Trigger> {
	readonly id: BrnTriggerId;
	readonly trigger: Trigger;
	/** Of two triggers with one id, the one that took it last holds it. The other one is not found by it. */
	readonly holdsId: boolean;
}

type Registered<Trigger> = readonly BrnRegisteredTrigger<Trigger>[];

function released<Trigger>(registered: Registered<Trigger>, id: BrnTriggerId): Registered<Trigger> {
	return registered.map((each) => (each.id === id && each.holdsId ? { ...each, holdsId: false } : each));
}

/** A trigger that takes the id of another one stands in its place, so it replaces it. */
export function brnWithTrigger<Trigger>(
	registered: Registered<Trigger>,
	id: BrnTriggerId,
	trigger: Trigger,
): Registered<Trigger> {
	const holder = registered.findIndex((each) => each.id === id && each.holdsId);
	const place = holder === -1 ? registered.length : holder;
	const others = released(registered, id);
	return [...others.slice(0, place), { id, trigger, holdsId: true }, ...others.slice(place)];
}

/** The holders of `before` keep their places. A trigger that gets a hold again stands behind them, as a new one does. */
function regainedLast<Trigger>(before: Registered<Trigger>, after: Registered<Trigger>): Registered<Trigger> {
	const held = new Set(before.filter(({ holdsId }) => holdsId).map(({ trigger }) => trigger));
	const regained = after.filter(({ holdsId, trigger }) => holdsId && !held.has(trigger));
	return [...after.filter((each) => !regained.includes(each)), ...regained];
}

export function brnWithRenamedTrigger<Trigger>(
	registered: Registered<Trigger>,
	id: BrnTriggerId,
	trigger: Trigger,
): Registered<Trigger> {
	const renamed = released(registered, id).map((each) =>
		each.trigger === trigger ? { id, trigger, holdsId: true } : each,
	);
	return regainedLast(registered, renamed);
}

export function brnTriggerHolders<Trigger>(registered: Registered<Trigger>): ReadonlyMap<BrnTriggerId, Trigger> {
	return new Map(registered.filter(({ holdsId }) => holdsId).map(({ id, trigger }) => [id, trigger]));
}

export function brnRenamedKeys<Trigger>(
	triggers: ReadonlyMap<BrnTriggerId, Trigger>,
	newId: (id: BrnTriggerId) => BrnTriggerId,
): ReadonlyMap<BrnTriggerId, Trigger> {
	return new Map([...triggers].map(([id, trigger]) => [newId(id), trigger]));
}

/** The new id of a trigger that its owner renamed. Who holds it is decided for all of them at once. */
export function brnWithOwnerId<Trigger>(
	registered: Registered<Trigger>,
	id: BrnTriggerId,
	trigger: Trigger,
): Registered<Trigger> {
	return registered.map((each) => (each.trigger === trigger ? { ...each, id } : each));
}

export interface BrnOwnerRename<Trigger> {
	/** The triggers with their new ids, each still with the hold it had before. */
	readonly renamed: Registered<Trigger>;
	/** The trigger of the open popup. */
	readonly open: Trigger | undefined;
	/** The new id that the popover remembers for a row whose trigger is gone. */
	readonly remembered: BrnTriggerId | null;
}

/**
 * Who holds which id after a rename by the owner. A holder holds its new id. Of several holders with one
 * id, the trigger of the open popup keeps it, else the last in the list. A trigger that had lost its id
 * to another one holds its id again if nobody else does, but does not take the id of a remembered row.
 */
export function brnHoldersAfterOwner<Trigger>(rename: BrnOwnerRename<Trigger>): Registered<Trigger> {
	const { renamed, open, remembered } = rename;
	const holders = new Map(renamed.filter(({ holdsId }) => holdsId).map(({ id, trigger }) => [id, trigger]));
	const opened = renamed.find(({ trigger }) => trigger === open);
	if (opened !== undefined) holders.set(opened.id, opened.trigger);
	for (const { id, trigger } of renamed) {
		if (!holders.has(id) && id !== remembered) holders.set(id, trigger);
	}
	const decided = renamed.map((each) => ({ ...each, holdsId: holders.get(each.id) === each.trigger }));
	return regainedLast(renamed, decided);
}
