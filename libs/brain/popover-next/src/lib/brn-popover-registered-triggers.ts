import type { BrnTriggerId } from './model/brn-popover-model';

export interface BrnRegisteredTrigger<Trigger> {
	readonly id: BrnTriggerId;
	readonly trigger: Trigger;
	/** Grows with every id a trigger takes: of two triggers with one id, the later claim holds it. */
	readonly claim: number;
}

type Registered<Trigger> = readonly BrnRegisteredTrigger<Trigger>[];

function nextClaim<Trigger>(registered: Registered<Trigger>): number {
	return registered.reduce((highest, { claim }) => Math.max(highest, claim), 0) + 1;
}

export function brnWithTrigger<Trigger>(
	registered: Registered<Trigger>,
	id: BrnTriggerId,
	trigger: Trigger,
): Registered<Trigger> {
	return [...registered, { id, trigger, claim: nextClaim(registered) }];
}

export function brnWithRenamedTrigger<Trigger>(
	registered: Registered<Trigger>,
	id: BrnTriggerId,
	trigger: Trigger,
): Registered<Trigger> {
	const claim = nextClaim(registered);
	return registered.map((each) => (each.trigger === trigger ? { id, trigger, claim } : each));
}

/** The trigger that holds each id, in the order of registration. */
export function brnTriggerHolders<Trigger>(registered: Registered<Trigger>): ReadonlyMap<BrnTriggerId, Trigger> {
	const latest = new Map<BrnTriggerId, number>();
	for (const { id, claim } of registered) latest.set(id, Math.max(claim, latest.get(id) ?? 0));
	return new Map(
		registered.filter(({ id, claim }) => latest.get(id) === claim).map(({ id, trigger }) => [id, trigger]),
	);
}
