import { type BrnPointerReversal, type BrnTravelSide, brnPointerReversed } from '@spartan-ng/brain/core/pure';
import type { BrnMenuPath, BrnMenuReversal } from './brn-menu-model';
import { type BrnBox, type BrnPoint, brnSafePolygon, brnSideOf } from './brn-menu-safe-polygon';

export interface BrnMenuPathStart<Item> {
	readonly item: Item;
	readonly exit: BrnPoint;
	readonly from: BrnBox;
	readonly pointerReversal: BrnPointerReversal;
}

function reversalFrom(kind: BrnPointerReversal, toward: BrnTravelSide, last: BrnPoint): BrnMenuReversal {
	switch (kind) {
		case 'ignored': {
			return { kind };
		}
		case 'closes': {
			return { kind, toward, last };
		}
	}
}

export function brnMenuPathStarted<Item>(left: BrnMenuPathStart<Item>, to: BrnBox): BrnMenuPath<Item> {
	const toward = brnSideOf(left.from, to);
	return {
		polygon: brnSafePolygon(left.exit, to, toward),
		trigger: left.item,
		reversal: reversalFrom(left.pointerReversal, toward, left.exit),
	};
}

export function brnMenuPathMoved<Item>(path: BrnMenuPath<Item>, point: BrnPoint): BrnMenuPath<Item> {
	switch (path.reversal.kind) {
		case 'ignored': {
			return path;
		}
		case 'closes': {
			return { ...path, reversal: { ...path.reversal, last: point } };
		}
	}
}

export function brnMenuPathReversed<Item>(path: BrnMenuPath<Item>, point: BrnPoint): boolean {
	switch (path.reversal.kind) {
		case 'ignored': {
			return false;
		}
		case 'closes': {
			return brnPointerReversed(path.reversal.toward, path.reversal.last, point);
		}
	}
}
