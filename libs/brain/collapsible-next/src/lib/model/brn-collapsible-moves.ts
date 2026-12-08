import {
	brnCollapsibleExtentOf,
	brnCollapsibleHeldStyles,
	brnCollapsibleKeepsMounted,
	brnCollapsibleShared,
	brnCollapsibleStatus,
} from './brn-collapsible-derived';
import type {
	BrnCollapsibleCommand,
	BrnCollapsibleInlineStyle,
	BrnCollapsibleKnownMotion,
	BrnCollapsibleLive,
	BrnCollapsibleStep,
} from './brn-collapsible-model';

type Live<P, R, S> = BrnCollapsibleLive<P, R, S>;
type Command<P, R, S> = BrnCollapsibleCommand<P, R, S>;
type Step<P, R, S> = BrnCollapsibleStep<P, R, S>;

export function brnCollapsibleKept<P, R, S>(state: Live<P, R, S>): Step<P, R, S> {
	return { state, commands: [] };
}

export function brnMountCommands<P, R, S>(state: Live<P, R, S>): readonly Command<P, R, S>[] {
	return state.presence.kind === 'attached' ? [{ type: 'mount-panel', presence: state.presence.presence }] : [];
}

export function brnUnmountCommands<P, R, S>(state: Live<P, R, S>): readonly Command<P, R, S>[] {
	return state.presence.kind === 'attached' && !brnCollapsibleKeepsMounted(state)
		? [{ type: 'unmount-panel', presence: state.presence.presence }]
		: [];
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
		commands: [
			...brnMountCommands(state),
			{ type: 'measure-panel', change, purpose: instant ? 'revealing' : 'opening' },
		],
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
	const rested: Live<P, R, S> = {
		...brnCollapsibleShared(state),
		kind: 'closed',
		motion,
		reveal: { kind: 'none' },
	};
	return { state: rested, commands: brnUnmountCommands(rested) };
}
