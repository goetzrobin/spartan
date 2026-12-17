import type { BrnSide } from '../positioning/brn-placement';

export interface BrnPopoverPopupAnchoring {
	readonly position: 'absolute' | null;
	readonly top: '0' | null;
	readonly right: '0' | null;
	readonly bottom: '0' | null;
	readonly left: '0' | null;
}

const UNANCHORED: BrnPopoverPopupAnchoring = { position: null, top: null, right: null, bottom: null, left: null };

export function brnPopoverPopupAnchoring(sized: boolean, side: BrnSide | null): BrnPopoverPopupAnchoring {
	if (!sized || side === null) return UNANCHORED;
	switch (side) {
		case 'top': {
			return { ...UNANCHORED, position: 'absolute', bottom: '0', left: '0' };
		}
		case 'left': {
			return { ...UNANCHORED, position: 'absolute', top: '0', right: '0' };
		}
		case 'bottom':
		case 'right': {
			return UNANCHORED;
		}
	}
}
