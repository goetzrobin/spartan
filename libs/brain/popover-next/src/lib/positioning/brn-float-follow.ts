import { type AutoUpdateOptions, autoUpdate, computePosition } from '@floating-ui/dom';
import { type BrnAnchor, brnAnchorElement, brnAnchorGone } from '../brn-popover-virtual-anchor';
import {
	type BrnFloatMethod,
	type BrnFloatRootBoundary,
	type BrnFloatSettings,
	brnApplyFloat,
	brnFloatIsRtl,
	brnFloatMiddleware,
	brnFloatOptions,
	brnFloatPlacement,
	brnFloatPlatform,
} from './brn-float';
import type { BrnPlacement, BrnSide } from './brn-placement';

export interface BrnFloatTarget {
	readonly anchor: BrnAnchor;
	readonly positioner: HTMLElement;
	readonly popup: HTMLElement | null;
	readonly arrow: HTMLElement | null;
	readonly method: BrnFloatMethod;
	readonly rootBoundary: BrnFloatRootBoundary;
	readonly settings: BrnFloatSettings;
	readonly reference: ((anchor: BrnAnchor, side: BrnSide) => BrnAnchor) | null;
}

export type BrnFloatPlaced = (
	placement: BrnPlacement,
	revealing: boolean,
	placeAs: (method: BrnFloatMethod) => BrnPlacement,
) => void;

export type BrnFloatFollows = AutoUpdateOptions;

export function brnFloatUpdater(target: BrnFloatTarget, active: () => boolean, placed: BrnFloatPlaced): () => void {
	const { anchor, positioner, popup, arrow, method, rootBoundary, settings, reference } = target;
	return () => {
		const element = brnAnchorElement(anchor, positioner);
		const rtl = brnFloatIsRtl(positioner, element);
		const options = brnFloatOptions(settings, rtl);
		const placedAgainst = reference === null ? anchor : reference(anchor, options.side);
		void computePosition(placedAgainst, positioner, {
			strategy: 'fixed',
			placement: brnFloatPlacement(options),
			middleware: brnFloatMiddleware(options, arrow, method, rootBoundary),
			platform: brnFloatPlatform(element),
		}).then((result) => {
			if (!active()) return;
			if (brnAnchorGone(anchor)) {
				positioner.toggleAttribute('data-anchor-hidden', true);
				return;
			}
			const revealing = positioner.hasAttribute('data-anchor-hidden');
			const placeAs = (as: BrnFloatMethod): BrnPlacement =>
				brnApplyFloat(positioner, result, options.naming, arrow, popup, as);
			placed(placeAs(method), revealing, placeAs);
		});
	};
}

export function brnFollowFloat(target: BrnFloatTarget, follows: BrnFloatFollows, placed: BrnFloatPlaced): () => void {
	const run = { active: true };
	const update = brnFloatUpdater(target, () => run.active, placed);
	const stop = autoUpdate(target.anchor, target.positioner, update, follows);
	const stopDirection = brnOnDirectionChange(target.positioner.ownerDocument, update);
	return () => {
		run.active = false;
		stop();
		stopDirection();
	};
}

function brnOnDirectionChange(document: Document, changed: () => void): () => void {
	const observer = new MutationObserver(changed);
	observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'], subtree: true });
	return () => {
		observer.disconnect();
	};
}
