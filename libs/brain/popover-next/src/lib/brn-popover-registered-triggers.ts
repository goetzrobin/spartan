import type { BrnTriggerId } from './model/brn-popover-model';

/** What a trigger has of its id: it is found by it, it gets it when the holder leaves, or another one took it. */
export type BrnTriggerHold = 'holds' | 'waits' | 'lost';

export interface BrnRegisteredTrigger<Trigger> {
	readonly id: BrnTriggerId;
	readonly trigger: Trigger;
	/** One waits if the owner gave it an id that another one holds. One loses its id if another one takes it. */
	readonly hold: BrnTriggerHold;
}

type Registered<Trigger> = readonly BrnRegisteredTrigger<Trigger>[];

function holds<Trigger>({ hold }: BrnRegisteredTrigger<Trigger>): boolean {
	return hold === 'holds';
}

/** A trigger that takes the id of another one stands in its place, so it replaces it. */
export function brnWithTrigger<Trigger>(
	registered: Registered<Trigger>,
	id: BrnTriggerId,
	trigger: Trigger,
): Registered<Trigger> {
	const holder = registered.findIndex((each) => each.id === id && holds(each));
	const place = holder === -1 ? registered.length : holder;
	const others = registered.map((each): BrnRegisteredTrigger<Trigger> =>
		each.id === id ? { ...each, hold: 'lost' } : each,
	);
	return [...others.slice(0, place), { id, trigger, hold: 'holds' }, ...others.slice(place)];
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
	return new Map(registered.filter(holds).map(({ id, trigger }) => [id, trigger]));
}

export function brnSameHolders<Trigger>(
	some: ReadonlyMap<BrnTriggerId, Trigger>,
	others: ReadonlyMap<BrnTriggerId, Trigger>,
): boolean {
	const entries = [...others];
	return (
		some.size === entries.length &&
		[...some].every(([id, trigger], index) => entries[index]?.[0] === id && entries[index]?.[1] === trigger)
	);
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
	/** The triggers as they were before the rename. */
	readonly before: Registered<Trigger>;
	/** The triggers with their new ids, each still with the hold it had before. */
	readonly renamed: Registered<Trigger>;
	/** The trigger that holds the id the open or closing popup is at. */
	readonly open: Trigger | undefined;
	/** The id that the popover remembers after the rename, if no trigger held the one before it. */
	readonly remembered: BrnTriggerId | null;
}

/**
 * Who holds which id after a rename by the owner: the trigger of the popup, else one whose id changed,
 * else the holder. Of several whose id changed it is the last in the list, but one that held an id before
 * comes before one that did not. An id that is left goes to one that waited for the holder the owner has
 * just renamed, else to the first one that had lost it, if the popover does not remember it.
 *
 * The others whose id changed wait for the holder to leave, and so does one that waited already, unless
 * the owner gave the id to another one now. Holders keep their places, and one that had lost its id
 * stands behind them.
 */
export function brnHoldersAfterOwner<Trigger>(rename: BrnOwnerRename<Trigger>): Registered<Trigger> {
	const { before, renamed, open, remembered } = rename;
	const idBefore = new Map(before.map(({ id, trigger }) => [trigger, id]));
	const changed = (each: BrnRegisteredTrigger<Trigger>) => idBefore.get(each.trigger) !== each.id;
	const kept = renamed.filter((each) => !changed(each));
	const moved = renamed.filter(changed);
	const waited = kept.filter(({ hold }) => hold === 'waits');
	const awaited = new Set(waited.map(({ id }) => id));
	const heldBefore = brnTriggerHolders(before);
	const lost = kept.filter(({ hold, id }) => hold === 'lost' && id !== remembered && !awaited.has(id));
	const ranked = [
		...lost.reverse(),
		...waited.filter(({ id }) => heldBefore.has(id)),
		...kept.filter(holds),
		...moved.filter((each) => !holds(each)),
		...moved.filter(holds),
		...renamed.filter(({ trigger }) => trigger === open),
	];
	const holders = new Map(ranked.map((each) => [each.id, each]));
	const holdOf = (each: BrnRegisteredTrigger<Trigger>): BrnTriggerHold => {
		const holder = holders.get(each.id);
		if (holder === undefined) return each.hold;
		if (holder === each) return 'holds';
		return changed(each) || (each.hold === 'waits' && !changed(holder)) ? 'waits' : 'lost';
	};
	const decided = renamed.map((each) => ({ ...each, hold: holdOf(each) }));
	const regained = decided.filter((each, index) => holds(each) && renamed[index]?.hold === 'lost');
	return [...decided.filter((each) => !regained.includes(each)), ...regained];
}

/** Of several that wait for one id, the last in the list gets it. Each keeps its place. */
function withHeirs<Trigger>(registered: Registered<Trigger>, waiting: Registered<Trigger>): Registered<Trigger> {
	if (waiting.length === 0) return registered;
	const heirs = new Map(waiting.map(({ id, trigger }) => [id, trigger]));
	return registered.map((each) => (heirs.get(each.id) === each.trigger ? { ...each, hold: 'holds' } : each));
}

/** Every id that nobody holds goes to a trigger that waits for it. */
export function brnWithFreeIds<Trigger>(registered: Registered<Trigger>): Registered<Trigger> {
	const taken = brnTriggerHolders(registered);
	const waiting = registered.filter(({ id, hold }) => hold === 'waits' && !taken.has(id));
	return withHeirs(registered, waiting);
}

/** If the trigger held its id and another one waits for it, that one holds it at once. */
export function brnWithoutTrigger<Trigger>(registered: Registered<Trigger>, trigger: Trigger): Registered<Trigger> {
	const others = registered.filter((each) => each.trigger !== trigger);
	const left = registered.find((each) => each.trigger === trigger && holds(each));
	const waiting = others.filter(({ id, hold }) => hold === 'waits' && id === left?.id);
	return withHeirs(others, waiting);
}
