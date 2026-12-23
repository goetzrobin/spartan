import type { BrnPopoverEvent, BrnTriggerId } from './brn-popover-model';
import {
	type BrnRegisteredTrigger,
	brnHoldersAfterOwner,
	brnTriggerHolders,
	brnWithFreeIds,
	brnWithRenamedTrigger,
	brnWithoutTrigger,
} from './brn-popover-registry-list';
import {
	type BrnPopupPlace,
	type BrnTriggerUpdate,
	brnRenameReport,
	brnUpdateChanges,
} from './brn-popover-rename-report';

type Holders<Trigger> = ReadonlyMap<BrnTriggerId, Trigger>;

/** The changes of one pass of change detection. It ends in the microtask after its first change. */
export type BrnRegistryUpdate<Trigger> =
	{ readonly kind: 'none' } | ({ readonly kind: 'running' } & BrnTriggerUpdate<Trigger>);

export interface BrnRegistryState<Trigger, Payload> {
	/** Every registered trigger, also one whose id another trigger holds. */
	readonly registered: readonly BrnRegisteredTrigger<Trigger>[];
	readonly update: BrnRegistryUpdate<Trigger>;
	/** The payload of the holder that was removed last, which a popup left without its trigger shows. */
	readonly removed: { readonly id: BrnTriggerId; readonly payload: Payload | undefined } | null;
}

export type BrnRegistryEvent<Trigger, Payload> =
	| { readonly type: 'registered'; readonly trigger: Trigger; readonly id: BrnTriggerId }
	| { readonly type: 'renamed'; readonly trigger: Trigger; readonly id: BrnTriggerId }
	| {
			readonly type: 'owner-renamed';
			/** The id each trigger has now. */
			readonly ids: ReadonlyMap<Trigger, BrnTriggerId>;
			/** The new id of each id that `brnRegistryIds` gives. */
			readonly newIds: ReadonlyMap<BrnTriggerId, BrnTriggerId>;
	  }
	| { readonly type: 'removed'; readonly trigger: Trigger; readonly payload: Payload | undefined }
	| { readonly type: 'update-ended' };

/** Only the handle sends these events. */
export type BrnRegistryOutsideEvent = never;

export type BrnRegistryCommand = { readonly type: 'end-update-in-microtask' };

/** What the popover has to hear, in this order, once the list is written. */
export type BrnRegistryNews = readonly BrnPopoverEvent[];

export interface BrnRegistryStep<Trigger, Payload> {
	readonly state: BrnRegistryState<Trigger, Payload>;
	readonly commands: readonly BrnRegistryCommand[];
	readonly result: BrnRegistryNews;
}

type State<Trigger, Payload> = BrnRegistryState<Trigger, Payload>;
type EventOf<Trigger, Payload, Type> = Extract<BrnRegistryEvent<Trigger, Payload>, { type: Type }>;
type Running<Trigger> = Extract<BrnRegistryUpdate<Trigger>, { kind: 'running' }>;

export function brnInitialRegistry<Trigger, Payload>(): BrnRegistryState<Trigger, Payload> {
	return { registered: [], update: { kind: 'none' }, removed: null };
}

function step<Trigger, Payload>(
	before: State<Trigger, Payload>,
	state: State<Trigger, Payload>,
	news: BrnRegistryNews,
): BrnRegistryStep<Trigger, Payload> {
	const starts = before.update.kind === 'none' && state.update.kind === 'running';
	return { state, commands: starts ? [{ type: 'end-update-in-microtask' }] : [], result: news };
}

function running<Trigger, Payload>({ registered, update }: State<Trigger, Payload>): Running<Trigger> {
	switch (update.kind) {
		case 'running': {
			return update;
		}
		case 'none': {
			const holders = brnTriggerHolders(registered);
			return { kind: 'running', known: holders, atStart: holders, renames: new Map(), removals: 0 };
		}
	}
}

function mounted(id: BrnTriggerId): BrnPopoverEvent {
	return { type: 'trigger-mounted', trigger: id };
}

function newHolders<Trigger>(before: Holders<Trigger>, after: Holders<Trigger>): BrnPopoverEvent[] {
	return [...after].filter(([id, trigger]) => before.get(id) !== trigger).map(([id]) => mounted(id));
}

function onRegistered<Trigger, Payload>(
	state: State<Trigger, Payload>,
	{ trigger, id }: EventOf<Trigger, Payload, 'registered'>,
): BrnRegistryStep<Trigger, Payload> {
	return step(state, { ...state, registered: brnWithRenamedTrigger(state.registered, id, trigger) }, [mounted(id)]);
}

function onRenamed<Trigger, Payload>(
	state: State<Trigger, Payload>,
	{ trigger, id }: EventOf<Trigger, Payload, 'renamed'>,
): BrnRegistryStep<Trigger, Payload> {
	const entry = state.registered.find((each) => each.trigger === trigger);
	if (entry === undefined || entry.id === id) return step(state, state, []);
	const update = running(state);
	const renames = new Map(update.renames).set(trigger, id);
	const registered = brnWithRenamedTrigger(state.registered, id, trigger);
	return step(state, { ...state, registered, update: { ...update, renames } }, [mounted(id)]);
}

/** Every id the owner may have given: those of the update, of the popup and of the holder removed last. */
export function brnRegistryIds<Trigger, Payload>(
	state: BrnRegistryState<Trigger, Payload>,
	popup: BrnPopupPlace | null,
): readonly BrnTriggerId[] {
	const others = [popup?.id, state.removed?.id].filter((id) => id !== undefined);
	return [...new Set([...running(state).known.keys(), ...others])];
}

function onOwnerRenamed<Trigger, Payload>(
	state: State<Trigger, Payload>,
	event: EventOf<Trigger, Payload, 'owner-renamed'>,
	popup: BrnPopupPlace | null,
): BrnRegistryStep<Trigger, Payload> {
	const newId = (id: BrnTriggerId) => event.newIds.get(id) ?? id;
	const before = state.registered;
	const renamed = before.map((each) => ({ ...each, id: event.ids.get(each.trigger) ?? each.id }));
	const holders = brnTriggerHolders(before);
	const open = popup === null ? undefined : holders.get(popup.id);
	const opened = renamed.find(({ trigger }) => trigger === open);
	const expected = popup === null ? null : newId(popup.id);
	const inUse = open === undefined && renamed.some(({ id }) => id === expected);
	const to = opened?.id ?? (inUse ? (popup?.id ?? null) : expected);
	const remembered = open === undefined ? to : null;
	const registered = brnHoldersAfterOwner({ before, renamed, open, remembered });

	const update = running(state);
	const ownRenames = [...update.renames].map(([trigger, id]) => [trigger, event.ids.get(trigger) ?? id] as const);
	const known = new Map([...update.known].map(([id, trigger]) => [newId(id), trigger]));
	const pending = popup === null ? undefined : update.known.get(popup.id);
	if (to !== null && pending !== undefined) known.set(to, pending);

	const { removed } = state;
	const keepsRemoved = removed === null || (inUse && removed.id === popup?.id);
	const follows: BrnPopoverEvent[] =
		popup === null || to === null || to === popup.id ? [] : [{ type: 'trigger-renamed', from: popup.id, to }];
	return step(
		state,
		{
			registered,
			update: { ...update, known, renames: new Map(ownRenames) },
			removed: keepsRemoved ? removed : { ...removed, id: newId(removed.id) },
		},
		[...follows, ...newHolders(holders, brnTriggerHolders(registered))],
	);
}

function onRemoved<Trigger, Payload>(
	state: State<Trigger, Payload>,
	{ trigger, payload }: EventOf<Trigger, Payload, 'removed'>,
): BrnRegistryStep<Trigger, Payload> {
	const registered = brnWithoutTrigger(state.registered, trigger);
	const left = state.registered.find((each) => each.trigger === trigger && each.hold === 'holds');
	if (left === undefined) return step(state, { ...state, registered }, []);
	if (brnTriggerHolders(registered).has(left.id)) {
		return step(state, { ...state, registered }, [{ type: 'trigger-replaced', trigger: left.id }]);
	}
	const update = running(state);
	return step(
		state,
		{ registered, update: { ...update, removals: update.removals + 1 }, removed: { id: left.id, payload } },
		[{ type: 'trigger-removed', trigger: left.id }],
	);
}

/** After a lone rename the popup has gone with its trigger. After several it stays with the id. */
function onUpdateEnded<Trigger, Payload>(
	state: State<Trigger, Payload>,
	popup: BrnPopupPlace | null,
): BrnRegistryStep<Trigger, Payload> {
	const update = state.update;
	switch (update.kind) {
		case 'none': {
			return step(state, state, []);
		}
		case 'running': {
			const alone = brnUpdateChanges(update) === 1;
			const registered = brnWithFreeIds(state.registered);
			const [before, after] = [brnTriggerHolders(state.registered), brnTriggerHolders(registered)];
			const report = popup === null ? null : brnRenameReport({ update, holders: alone ? before : after, popup });
			const reported = report === null ? [] : [report];
			const given = newHolders(before, after);
			return step(
				state,
				{ ...state, registered, update: { kind: 'none' } },
				alone ? [...reported, ...given] : [...given, ...reported],
			);
		}
	}
}

/** `popup` is where the popover is when the event comes. */
export function nextBrnRegistry<Trigger, Payload>(
	state: BrnRegistryState<Trigger, Payload>,
	event: BrnRegistryEvent<Trigger, Payload>,
	popup: BrnPopupPlace | null,
): BrnRegistryStep<Trigger, Payload> {
	switch (event.type) {
		case 'registered': {
			return onRegistered(state, event);
		}
		case 'renamed': {
			return onRenamed(state, event);
		}
		case 'owner-renamed': {
			return onOwnerRenamed(state, event, popup);
		}
		case 'removed': {
			return onRemoved(state, event);
		}
		case 'update-ended': {
			return onUpdateEnded(state, popup);
		}
	}
}
