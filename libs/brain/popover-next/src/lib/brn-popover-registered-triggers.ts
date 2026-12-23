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

/** A trigger that renames itself leaves its place and registers anew: a list that reuses elements does so too. */
export function brnWithRenamedTrigger<Trigger>(
	registered: Registered<Trigger>,
	id: BrnTriggerId,
	trigger: Trigger,
): Registered<Trigger> {
	const others = registered.filter((each) => each.trigger !== trigger);
	return brnWithTrigger(others, id, trigger);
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
	/** The id that the popover remembers after the rename, if no trigger held the one before it. */
	readonly remembered: BrnTriggerId | null;
}

/**
 * Who holds which id after a rename by the owner. A holder holds its new id. Of several holders with one
 * id, the trigger of the open popup keeps it, else the last in the list. A trigger that had lost its id
 * to another one holds its id again if nobody else does, but does not take the id that the
 * popover remembers. Holders keep their places, and one that holds its id again stands behind them.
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
	const regained = decided.filter(({ holdsId }, index) => holdsId && renamed[index]?.holdsId !== true);
	return [...decided.filter((each) => !regained.includes(each)), ...regained];
}

export interface BrnEndOfOwnerRename<Trigger> {
	readonly registered: Registered<Trigger>;
	/** The triggers as they were before the rename. */
	readonly before: Registered<Trigger>;
	/** The id where the open popup is now. */
	readonly remembered: BrnTriggerId | null;
}

/**
 * The end of a pass in which the owner renamed: an id that nobody holds goes to the first trigger in the
 * list that has it. That one may have stepped back for one that has moved on since. A trigger does not
 * get back the id it had before the rename if the open popup remembers it: the popup would move to it.
 * One that held an id before the rename keeps its place.
 */
export function brnWithFreeIds<Trigger>(end: BrnEndOfOwnerRename<Trigger>): Registered<Trigger> {
	const { registered, before, remembered } = end;
	const taken = brnTriggerHolders(registered);
	const kept = new Set(before.filter(({ id }) => id === remembered).map(({ trigger }) => trigger));
	const free = new Map(
		registered
			.filter(({ id, trigger }) => !taken.has(id) && !(id === remembered && kept.has(trigger)))
			.map(({ id, trigger }) => [id, trigger] as const)
			.reverse(),
	);
	const decided = registered.map((each) => (free.get(each.id) === each.trigger ? { ...each, holdsId: true } : each));
	const heldBefore = new Set(before.filter(({ holdsId }) => holdsId).map(({ trigger }) => trigger));
	const last = decided.filter(({ id, trigger }) => free.get(id) === trigger && !heldBefore.has(trigger));
	return [...decided.filter((each) => !last.includes(each)), ...last];
}
