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

/** For a rename of all: a trigger that shares its id with others and holds it takes the new one last. */
export function brnHoldersLast<Trigger>(registered: Registered<Trigger>): readonly Trigger[] {
	const evicted = registered.filter(({ holdsId }) => !holdsId);
	const holders = registered.filter(({ holdsId }) => holdsId);
	return [...evicted, ...holders].map(({ trigger }) => trigger);
}

export function brnRenamedKeys<Trigger>(
	triggers: ReadonlyMap<BrnTriggerId, Trigger>,
	newId: (id: BrnTriggerId) => BrnTriggerId,
): ReadonlyMap<BrnTriggerId, Trigger> {
	return new Map([...triggers].map(([id, trigger]) => [newId(id), trigger]));
}

/** The triggers whose id another one took, each with the new id of that id. */
export function brnEvictedTriggers<Trigger>(
	registered: Registered<Trigger>,
	newId: (id: BrnTriggerId) => BrnTriggerId,
): ReadonlyMap<Trigger, BrnTriggerId> {
	return new Map(registered.filter(({ holdsId }) => !holdsId).map(({ id, trigger }) => [trigger, newId(id)]));
}

/** A new name for an id does not give it back to a trigger that lost it. Another id does. */
export function brnStillEvicted<Trigger>(
	registered: Registered<Trigger>,
	evicted: ReadonlyMap<Trigger, BrnTriggerId>,
): Registered<Trigger> {
	return registered.map((each) => (evicted.get(each.trigger) === each.id ? { ...each, holdsId: false } : each));
}
