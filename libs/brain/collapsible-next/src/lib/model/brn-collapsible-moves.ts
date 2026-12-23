import {
	brnCollapsibleExtentOf,
	brnCollapsibleHeldStyles,
	brnCollapsibleKeepsMounted,
	brnCollapsibleMounted,
	brnCollapsibleShared,
	brnCollapsibleStatus,
} from './brn-collapsible-derived';
import type {
	BrnCollapsibleCommand,
	BrnCollapsibleInlineStyle,
	BrnCollapsibleKnownMotion,
	BrnCollapsibleLive,
	BrnCollapsibleMounted,
	BrnCollapsiblePresenceSlot,
	BrnCollapsibleStep,
} from './brn-collapsible-model';

type Live<P, R, S> = BrnCollapsibleLive<P, R, S>;
type Command<P, R, S> = BrnCollapsibleCommand<P, R, S>;
type Step<P, R, S> = BrnCollapsibleStep<P, R, S>;

export function brnCollapsibleKept<P, R, S>(state: Live<P, R, S>): Step<P, R, S> {
	return { state, commands: [] };
}

type Attached<R> = Extract<BrnCollapsiblePresenceSlot<R>, { readonly kind: 'attached' }>;

interface MovedMount<P, R, S> {
	readonly mounted: BrnCollapsibleMounted;
	readonly commands: readonly Command<P, R, S>[];
}

function wantedMount<P, R, S>({ mounted, presence }: Attached<R>): MovedMount<P, R, S> {
	switch (mounted) {
		case 'no': {
			return { mounted: 'due', commands: [{ type: 'queue-mount', presence }] };
		}
		case 'due':
		case 'yes': {
			return { mounted, commands: [] };
		}
	}
}

function unwantedMount<P, R, S>({ mounted, presence }: Attached<R>): MovedMount<P, R, S> {
	switch (mounted) {
		case 'no':
		case 'due': {
			return { mounted: 'no', commands: [] };
		}
		case 'yes': {
			return { mounted: 'no', commands: [{ type: 'unmount-panel', presence }] };
		}
	}
}

export function brnCollapsibleMountDue<P, R, S>(state: Live<P, R, S>, presence: R): Step<P, R, S> {
	const slot = state.presence;
	if (slot.kind !== 'attached' || slot.presence !== presence) return brnCollapsibleKept(state);
	switch (slot.mounted) {
		case 'no':
		case 'yes': {
			return brnCollapsibleKept(state);
		}
		case 'due': {
			return {
				state: { ...state, presence: { ...slot, mounted: 'yes' } },
				commands: [{ type: 'mount-panel', presence }],
			};
		}
	}
}

export function brnCollapsiblePresenceReconciled<P, R, S>(step: Step<P, R, S>): Step<P, R, S> {
	const state = step.state;
	if (state.kind === 'destroyed' || state.presence.kind !== 'attached') return step;
	const wanted = brnCollapsibleMounted(state) || brnCollapsibleKeepsMounted(state);
	const moved = wanted ? wantedMount<P, R, S>(state.presence) : unwantedMount<P, R, S>(state.presence);
	if (moved.mounted === state.presence.mounted) return step;
	return {
		state: { ...state, presence: { ...state.presence, mounted: moved.mounted } },
		commands: [...moved.commands, ...step.commands],
	};
}

export function brnRestoreCommands<P, R, S>(
	state: Live<P, R, S>,
	styles: readonly BrnCollapsibleInlineStyle[],
): readonly Command<P, R, S>[] {
	return state.panel.kind === 'attached' && styles.length > 0
		? [{ type: 'restore-styles', panel: state.panel.panel, styles }]
		: [];
}

export function brnCollapsibleOpened<P, R, S>(state: Live<P, R, S>, instant: boolean): Step<P, R, S> {
	const change = state.change + 1;
	return {
		state: { ...brnCollapsibleShared(state), kind: 'opening', instant, change },
		commands: [{ type: 'measure-panel', change, purpose: instant ? 'revealing' : 'opening' }],
	};
}

export function brnCollapsibleClosed<P, R, S>(state: Live<P, R, S>): Step<P, R, S> {
	const change = state.change + 1;
	return {
		state: {
			...brnCollapsibleShared(state),
			kind: 'closing',
			extent: brnCollapsibleExtentOf(state),
			starting: brnCollapsibleStatus(state) === 'starting',
			change,
		},
		commands: [
			...brnRestoreCommands(state, brnCollapsibleHeldStyles(state)),
			{ type: 'measure-panel', change, purpose: 'closing' },
		],
	};
}

export function brnCollapsibleRested<P, R, S>(state: Live<P, R, S>, motion: BrnCollapsibleKnownMotion): Step<P, R, S> {
	return {
		state: { ...brnCollapsibleShared(state), kind: 'closed', motion, reveal: { kind: 'none' } },
		commands: [],
	};
}
