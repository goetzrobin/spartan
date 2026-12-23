import { brnDefaultContext } from './brn-popover-context';
import { brnPopoverActiveTrigger, brnPopoverAnchorTrigger } from './brn-popover-derived';
import type { BrnPopoverEvent, BrnPopoverState, BrnTriggerId } from './brn-popover-model';
import { toBrnTriggerId } from './brn-popover-model';
import { brnTriggerHolders } from './brn-popover-registry-list';
import { type BrnRegistryEvent, brnInitialRegistry, nextBrnRegistry } from './brn-popover-registry-model';
import { initialBrnPopoverState, nextBrnPopoverState } from './brn-popover-transition';

export type Name = 'first' | 'second' | 'new';
type Place = Name | 'hidden' | 'none' | 'closed';

const context = brnDefaultContext(false);
const id = (name: string): BrnTriggerId => toBrnTriggerId(name);

/** What the popover of either world made of the events it heard. */
class Popover {
	private readonly _told: { state: BrnPopoverState } = { state: initialBrnPopoverState(false, context) };

	public hear(event: BrnPopoverEvent): void {
		this._told.state = nextBrnPopoverState(this._told.state, event, context).state;
	}

	public active(): BrnTriggerId | null {
		return brnPopoverActiveTrigger(this._told.state);
	}

	public anchor(): BrnTriggerId | null {
		return brnPopoverAnchorTrigger(this._told.state);
	}

	public place(holders: ReadonlyMap<BrnTriggerId, Name>): Place {
		if (this._told.state.kind !== 'open') return 'closed';
		const anchor = this.anchor();
		return anchor === null ? 'none' : (holders.get(anchor) ?? 'hidden');
	}
}

export interface World {
	readonly popover: Popover;
	register(trigger: Name, as: string): void;
	rename(trigger: Name, to: string): void;
	ownerRenames(triggers: readonly Name[], from: string, to: string): void;
	remove(trigger: Name): void;
	endUpdate(): void;
	holders(): ReadonlyMap<BrnTriggerId, Name>;
}

/** The handle as it was before the owner could rename its triggers: every trigger renames itself. */
export function mainWorld(): World {
	const popover = new Popover();
	const was: {
		triggers: ReadonlyMap<BrnTriggerId, Name>;
		before: ReadonlyMap<BrnTriggerId, Name> | null;
		removals: number;
	} = { triggers: new Map(), before: null, removals: 0 };
	const renames = new Map<Name, BrnTriggerId>();
	const idOf = (trigger: Name) => [...was.triggers].find(([, holder]) => holder === trigger)?.[0];
	const startBatch = () => {
		was.before ??= was.triggers;
	};
	const rename = (trigger: Name, to: string) => {
		const from = idOf(trigger);
		if (from === to) return;
		startBatch();
		renames.set(trigger, id(to));
		const next = new Map(was.triggers);
		if (from !== undefined) next.delete(from);
		was.triggers = next.set(id(to), trigger);
		popover.hear({ type: 'trigger-mounted', trigger: id(to) });
	};
	return {
		popover,
		register: (trigger, as) => {
			was.triggers = new Map(was.triggers).set(id(as), trigger);
			popover.hear({ type: 'trigger-mounted', trigger: id(as) });
		},
		rename,
		ownerRenames: (triggers, _from, to) => {
			for (const trigger of triggers) rename(trigger, to);
		},
		remove: (trigger) => {
			const from = idOf(trigger);
			if (from === undefined) return;
			startBatch();
			was.removals++;
			const next = new Map(was.triggers);
			next.delete(from);
			was.triggers = next;
			popover.hear({ type: 'trigger-removed', trigger: from });
		},
		endUpdate: () => {
			const active = popover.active();
			const trigger = active === null ? undefined : was.before?.get(active);
			const to = trigger === undefined ? undefined : renames.get(trigger);
			const changes = renames.size + was.removals;
			was.before = null;
			was.removals = 0;
			renames.clear();
			if (active === null || to === undefined || to === active) return;
			if (was.triggers.has(active)) popover.hear({ type: 'trigger-recycled', trigger: active, kept: true });
			else if (changes === 1) popover.hear({ type: 'trigger-renamed', from: active, to });
			else popover.hear({ type: 'trigger-recycled', trigger: active, kept: false });
		},
		holders: () => was.triggers,
	};
}

export function newWorld(): World {
	const popover = new Popover();
	const now = { state: brnInitialRegistry<Name, null>() };
	const send = (event: BrnRegistryEvent<Name, null>) => {
		const anchor = popover.anchor();
		const popup = anchor === null ? null : { id: anchor, owned: popover.active() !== null };
		const step = nextBrnRegistry(now.state, event, popup);
		now.state = step.state;
		for (const news of step.result) popover.hear(news);
	};
	return {
		popover,
		register: (trigger, as) => {
			send({ type: 'registered', trigger, id: id(as) });
		},
		rename: (trigger, to) => {
			send({ type: 'renamed', trigger, id: id(to) });
		},
		ownerRenames: (triggers, from, to) => {
			send({
				type: 'owner-renamed',
				ids: new Map(triggers.map((trigger) => [trigger, id(to)])),
				newIds: new Map([[id(from), id(to)]]),
			});
		},
		remove: (trigger) => {
			send({ type: 'removed', trigger, payload: null });
		},
		endUpdate: () => {
			send({ type: 'update-ended' });
		},
		holders: () => brnTriggerHolders(now.state.registered),
	};
}
