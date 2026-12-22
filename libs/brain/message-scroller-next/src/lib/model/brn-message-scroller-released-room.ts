import { type BrnMessageScrollerDraft, brnMessageScrollerSizeSpacer } from './brn-message-scroller-draft';
import { brnMessageScrollerTailSpacer } from './brn-message-scroller-geometry';
import { brnMessageScrollerToEnd } from './brn-message-scroller-jumps';

type Draft<Part, Watch> = BrnMessageScrollerDraft<Part, Watch>;

export type BrnMessageScrollerRoomUse =
	| { readonly kind: 'not-released' }
	| { readonly kind: 'not-reached' }
	| { readonly kind: 'entered'; readonly left: number }
	| { readonly kind: 'used-up' };

const NOT_RELEASED: BrnMessageScrollerRoomUse = { kind: 'not-released' };

export function brnMessageScrollerRoomUse<Part, Watch>(draft: Draft<Part, Watch>): BrnMessageScrollerRoomUse {
	const { state, view } = draft;
	if (view === null || state.spacerHeight === 0 || state.autoscrolling.kind === 'on') return NOT_RELEASED;
	switch (state.kind) {
		case 'following-bottom':
		case 'pinned-bottom':
		case 'anchored-to-message':
		case 'settling-jump': {
			return NOT_RELEASED;
		}
		case 'free-scrolling': {
			if (!state.settings.autoScroll || state.settings.releasedRoom === 'keep') return NOT_RELEASED;
			const entered = brnMessageScrollerTailSpacer(view, view.scrollTop);
			if (entered <= 0) return { kind: 'not-reached' };
			const left = state.spacerHeight - entered;
			return left > 0 ? { kind: 'entered', left } : { kind: 'used-up' };
		}
	}
}

export function brnMessageScrollerDrainReleasedRoom<Part, Watch>(
	draft: Draft<Part, Watch>,
	otherwise: (draft: Draft<Part, Watch>) => Draft<Part, Watch>,
): Draft<Part, Watch> {
	const use = brnMessageScrollerRoomUse(draft);
	switch (use.kind) {
		case 'not-released':
		case 'not-reached': {
			return otherwise(draft);
		}
		case 'entered': {
			return otherwise(brnMessageScrollerSizeSpacer(draft, use.left));
		}
		case 'used-up': {
			return brnMessageScrollerToEnd(draft, 'auto').draft;
		}
	}
}
