import type { BrnTriggerId } from './model/brn-popover-model';

export interface BrnRegisteredTrigger<Trigger> {
	readonly id: BrnTriggerId;
	readonly trigger: Trigger;
	/** Of two triggers with one id, the one that took it last holds it. The other gets it back only by taking it. */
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

export function brnWithRenamedTrigger<Trigger>(
	registered: Registered<Trigger>,
	id: BrnTriggerId,
	trigger: Trigger,
): Registered<Trigger> {
	return released(registered, id).map((each) => (each.trigger === trigger ? { id, trigger, holdsId: true } : each));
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
	readonly before: Registered<Trigger>;
	readonly after: Registered<Trigger>;
	/** The trigger of the open popup: of several holders that get one id, it keeps it. */
	readonly open: Trigger | undefined;
	/** The new ids of the ids in `before` that belong to triggers without a hold. */
	readonly evictedIds: ReadonlyMap<BrnTriggerId, BrnTriggerId>;
}

export function brnEvictedIds<Trigger>(
	registered: Registered<Trigger>,
	newId: (id: BrnTriggerId) => BrnTriggerId,
): ReadonlyMap<BrnTriggerId, BrnTriggerId> {
	return new Map(registered.filter(({ holdsId }) => !holdsId).map(({ id }) => [id, newId(id)]));
}

/**
 * Who holds which id after a rename by the owner. A holder holds its new id. A trigger that had lost
 * its id gets one only if the owner gave it another id than the one it had lost, and nobody holds it.
 */
export function brnHoldersAfterOwner<Trigger>(rename: BrnOwnerRename<Trigger>): Registered<Trigger> {
	const { before, after, open, evictedIds } = rename;
	const newIds = new Map(after.map(({ id, trigger }) => [trigger, id]));
	const oldHolders = new Map(before.filter(({ holdsId }) => holdsId).map(({ id, trigger }) => [id, trigger]));
	const holders = new Map(after.filter(({ holdsId }) => holdsId).map(({ id, trigger }) => [id, trigger]));
	const openId = open === undefined ? undefined : newIds.get(open);
	if (open !== undefined && openId !== undefined) holders.set(openId, open);
	for (const { id: lost, trigger, holdsId } of before) {
		const id = newIds.get(trigger);
		if (holdsId || id === undefined || holders.has(id)) continue;
		const taker = oldHolders.get(lost);
		const sameId = taker === undefined ? evictedIds.get(lost) : newIds.get(taker);
		if (id !== sameId) holders.set(id, trigger);
	}
	return after.map((each) => ({ ...each, holdsId: holders.get(each.id) === each.trigger }));
}
