import type { BrnRemovableView } from '@spartan-ng/brain/core';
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
	readonly view: BrnRemovableView;
	readonly commands: readonly Command<P, R, S>[];
}

function wantedMount<P, R, S>({ view, presence }: Attached<R>): MovedMount<P, R, S> {
	switch (view) {
		case 'absent': {
			return { view: 'queued', commands: [{ type: 'queue-mount', presence }] };
		}
		case 'removing': {
			return { view: 'created', commands: [] };
		}
		case 'queued':
		case 'created': {
			return { view, commands: [] };
		}
	}
}

function unwantedMount<P, R, S>({ view, presence }: Attached<R>): MovedMount<P, R, S> {
	switch (view) {
		case 'absent':
		case 'queued': {
			return { view: 'absent', commands: [] };
		}
		case 'created': {
			return { view: 'removing', commands: [{ type: 'queue-unmount', presence }] };
		}
		case 'removing': {
			return { view, commands: [] };
		}
	}
}

export function brnCollapsibleMountDue<P, R, S>(state: Live<P, R, S>, presence: R): Step<P, R, S> {
	const slot = state.presence;
	if (slot.kind !== 'attached' || slot.presence !== presence) return brnCollapsibleKept(state);
	switch (slot.view) {
		case 'absent':
		case 'created':
		case 'removing': {
			return brnCollapsibleKept(state);
		}
		case 'queued': {
			return {
				state: { ...state, presence: { ...slot, view: 'created' } },
				commands: [{ type: 'mount-panel', presence }],
			};
		}
	}
}

export function brnCollapsibleUnmountDue<P, R, S>(state: Live<P, R, S>, presence: R): Step<P, R, S> {
	const slot = state.presence;
	if (slot.kind !== 'attached' || slot.presence !== presence) return brnCollapsibleKept(state);
	switch (slot.view) {
		case 'absent':
		case 'queued':
		case 'created': {
			return brnCollapsibleKept(state);
		}
		case 'removing': {
			return {
				state: { ...state, presence: { ...slot, view: 'absent' } },
				commands: [{ type: 'unmount-panel', presence }],
			};
		}
	}
}

export function brnCollapsiblePresenceReconciled<P, R, S>(step: Step<P, R, S>): Step<P, R, S> {
	const state = step.state;
	if (state.kind === 'destroyed' || state.presence.kind !== 'attached') return step;
	const wanted = brnCollapsibleMounted(state) || brnCollapsibleKeepsMounted(state);
	const moved = wanted ? wantedMount<P, R, S>(state.presence) : unwantedMount<P, R, S>(state.presence);
	if (moved.view === state.presence.view) return step;
	return {
		state: { ...state, presence: { ...state.presence, view: moved.view } },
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
