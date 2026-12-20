import type { BrnAlign, BrnFloatSettings, BrnPlacement, BrnSideSetting } from '@spartan-ng/brain/popover-next';
import { type BrnToastAnchoring, brnToastSameAnchoring } from './brn-toast-anchoring';

export type BrnToastPositionerStage = 'unrendered' | 'rendered' | 'destroyed';

export interface BrnToastFollow<Anchor, Arrow> {
	readonly anchoring: BrnToastAnchoring<Anchor>;
	readonly arrow: Arrow | null;
}

export type BrnToastFloat<Anchor, Arrow> =
	| { readonly kind: 'idle' }
	| { readonly kind: 'following'; readonly token: number; readonly follow: BrnToastFollow<Anchor, Arrow> }
	| {
			readonly kind: 'placed';
			readonly token: number;
			readonly follow: BrnToastFollow<Anchor, Arrow>;
			readonly placement: BrnPlacement;
	  };

export interface BrnToastPositionerState<Anchor, Arrow> {
	readonly stage: BrnToastPositionerStage;
	readonly anchoring: BrnToastAnchoring<Anchor> | null;
	readonly settings: BrnFloatSettings;
	readonly arrow: Arrow | null;
	readonly float: BrnToastFloat<Anchor, Arrow>;
	readonly nextToken: number;
}

export type BrnToastPositionerEvent<Anchor, Arrow> =
	| {
			readonly type: 'props-changed';
			readonly anchoring: BrnToastAnchoring<Anchor> | null;
			readonly settings: BrnFloatSettings;
	  }
	| { readonly type: 'rendered' }
	| { readonly type: 'arrow-attached'; readonly arrow: Arrow }
	| { readonly type: 'arrow-detached'; readonly arrow: Arrow }
	| { readonly type: 'placed'; readonly token: number; readonly placement: BrnPlacement }
	| { readonly type: 'destroyed' };

export type BrnToastPositionerOutsideEvent<Anchor, Arrow> = Extract<
	BrnToastPositionerEvent<Anchor, Arrow>,
	{ readonly type: 'arrow-attached' | 'arrow-detached' }
>;

export type BrnToastPositionerCommand<Anchor, Arrow> =
	| { readonly type: 'start-follow'; readonly token: number; readonly follow: BrnToastFollow<Anchor, Arrow> }
	| { readonly type: 'stop-follow'; readonly token: number };

export interface BrnToastPositionerStep<Anchor, Arrow> {
	readonly state: BrnToastPositionerState<Anchor, Arrow>;
	readonly commands: readonly BrnToastPositionerCommand<Anchor, Arrow>[];
}

export function brnInitialToastPositioner<Anchor, Arrow>(
	settings: BrnFloatSettings,
): BrnToastPositionerState<Anchor, Arrow> {
	return { stage: 'unrendered', anchoring: null, settings, arrow: null, float: { kind: 'idle' }, nextToken: 1 };
}

function wanted<Anchor, Arrow>(state: BrnToastPositionerState<Anchor, Arrow>): BrnToastFollow<Anchor, Arrow> | null {
	if (state.stage !== 'rendered' || state.anchoring === null) return null;
	return { anchoring: state.anchoring, arrow: state.arrow };
}

function sameFollow<Anchor, Arrow>(a: BrnToastFollow<Anchor, Arrow>, b: BrnToastFollow<Anchor, Arrow>): boolean {
	return a.arrow === b.arrow && brnToastSameAnchoring(a.anchoring, b.anchoring);
}

function reconcile<Anchor, Arrow>(
	state: BrnToastPositionerState<Anchor, Arrow>,
): BrnToastPositionerStep<Anchor, Arrow> {
	const follow = wanted(state);
	const float = state.float;
	switch (float.kind) {
		case 'idle': {
			if (follow === null) return { state, commands: [] };
			const token = state.nextToken;
			return {
				state: { ...state, float: { kind: 'following', token, follow }, nextToken: token + 1 },
				commands: [{ type: 'start-follow', token, follow }],
			};
		}
		case 'following':
		case 'placed': {
			if (follow !== null && sameFollow(follow, float.follow)) return { state, commands: [] };
			const stop: BrnToastPositionerCommand<Anchor, Arrow> = { type: 'stop-follow', token: float.token };
			const idle = reconcile({ ...state, float: { kind: 'idle' } });
			return { state: idle.state, commands: [stop, ...idle.commands] };
		}
	}
}

function samePlacement(a: BrnPlacement, b: BrnPlacement): boolean {
	return a.side === b.side && a.physicalSide === b.physicalSide && a.align === b.align;
}

function placed<Anchor, Arrow>(
	state: BrnToastPositionerState<Anchor, Arrow>,
	token: number,
	placement: BrnPlacement,
): BrnToastPositionerStep<Anchor, Arrow> {
	const float = state.float;
	switch (float.kind) {
		case 'idle': {
			return { state, commands: [] };
		}
		case 'following': {
			if (float.token !== token) return { state, commands: [] };
			return { state: { ...state, float: { ...float, kind: 'placed', placement } }, commands: [] };
		}
		case 'placed': {
			if (float.token !== token || samePlacement(float.placement, placement)) return { state, commands: [] };
			return { state: { ...state, float: { ...float, placement } }, commands: [] };
		}
	}
}

function live<Anchor, Arrow>(
	state: BrnToastPositionerState<Anchor, Arrow>,
	event: BrnToastPositionerEvent<Anchor, Arrow>,
): BrnToastPositionerStep<Anchor, Arrow> {
	switch (event.type) {
		case 'props-changed': {
			return reconcile({ ...state, anchoring: event.anchoring, settings: event.settings });
		}
		case 'rendered': {
			return reconcile({ ...state, stage: 'rendered' });
		}
		case 'arrow-attached': {
			return reconcile({ ...state, arrow: event.arrow });
		}
		case 'arrow-detached': {
			return state.arrow === event.arrow ? reconcile({ ...state, arrow: null }) : { state, commands: [] };
		}
		case 'placed': {
			return placed(state, event.token, event.placement);
		}
		case 'destroyed': {
			return reconcile({ ...state, stage: 'destroyed' });
		}
	}
}

export function brnToastPositionerUpdate<Anchor, Arrow>(
	state: BrnToastPositionerState<Anchor, Arrow>,
	event: BrnToastPositionerEvent<Anchor, Arrow>,
): BrnToastPositionerStep<Anchor, Arrow> {
	switch (state.stage) {
		case 'unrendered':
		case 'rendered': {
			return live(state, event);
		}
		case 'destroyed': {
			return { state, commands: [] };
		}
	}
}

export function brnToastPositionerSide<Anchor, Arrow>(state: BrnToastPositionerState<Anchor, Arrow>): BrnSideSetting {
	return state.float.kind === 'placed' ? state.float.placement.side : state.settings.side;
}

export function brnToastPositionerAlign<Anchor, Arrow>(state: BrnToastPositionerState<Anchor, Arrow>): BrnAlign {
	return state.float.kind === 'placed' ? state.float.placement.align : state.settings.align;
}
