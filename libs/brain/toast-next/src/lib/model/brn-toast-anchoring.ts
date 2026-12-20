import type { BrnPx } from '@spartan-ng/brain/core';
import { brnPx } from '@spartan-ng/brain/core/pure';
import type {
	BrnAlign,
	BrnAlignCollision,
	BrnAnchor,
	BrnFallbackAxisSide,
	BrnFloatSettings,
	BrnOffset,
	BrnSideCollision,
	BrnSideSetting,
} from '@spartan-ng/brain/popover-next';

export type BrnToastAnchorSetting =
	{ readonly kind: 'unset' } | { readonly kind: 'set'; readonly anchor: BrnAnchor | null };

export interface BrnToastPositionerProps {
	readonly anchor: BrnToastAnchorSetting;
	readonly side: BrnSideSetting | null;
	readonly align: BrnAlign | null;
	readonly sideOffset: BrnOffset | null;
	readonly alignOffset: BrnOffset | null;
	readonly collisionPadding: BrnPx | null;
	readonly arrowPadding: BrnPx | null;
	readonly sideCollision: BrnSideCollision | null;
	readonly alignCollision: BrnAlignCollision | null;
	readonly fallbackAxisSide: BrnFallbackAxisSide | null;
	readonly disableAnchorTracking: boolean | null;
}

export interface BrnToastAnchoring<Anchor = BrnAnchor> {
	readonly anchor: Anchor;
	readonly settings: BrnFloatSettings;
	readonly tracking: boolean;
}

export const BRN_TOAST_NO_POSITIONER_PROPS: BrnToastPositionerProps = {
	anchor: { kind: 'unset' },
	side: null,
	align: null,
	sideOffset: null,
	alignOffset: null,
	collisionPadding: null,
	arrowPadding: null,
	sideCollision: null,
	alignCollision: null,
	fallbackAxisSide: null,
	disableAnchorTracking: null,
};

const DEFAULT_SETTINGS: BrnFloatSettings = {
	side: 'top',
	align: 'center',
	sideOffset: 0,
	alignOffset: 0,
	collisionPadding: brnPx(5),
	arrowPadding: brnPx(5),
	sideCollision: 'flip',
	alignCollision: 'flip',
	fallbackAxisSide: 'end',
};

function first<Value>(own: Value | null, carried: Value | null, fallback: Value): Value {
	return own ?? carried ?? fallback;
}

function anchorOf(own: BrnToastAnchorSetting, carried: BrnToastAnchorSetting): BrnAnchor | null {
	switch (own.kind) {
		case 'set': {
			return own.anchor;
		}
		case 'unset': {
			return carried.kind === 'set' ? carried.anchor : null;
		}
	}
}

export function brnToastAnchored(props: BrnToastPositionerProps | null): boolean {
	return props !== null && props.anchor.kind === 'set';
}

export function brnToastFloatSettings(
	own: BrnToastPositionerProps,
	carried: BrnToastPositionerProps | null,
): BrnFloatSettings {
	const toast = carried ?? BRN_TOAST_NO_POSITIONER_PROPS;
	return {
		side: first(own.side, toast.side, DEFAULT_SETTINGS.side),
		align: first(own.align, toast.align, DEFAULT_SETTINGS.align),
		sideOffset: first(own.sideOffset, toast.sideOffset, DEFAULT_SETTINGS.sideOffset),
		alignOffset: first(own.alignOffset, toast.alignOffset, DEFAULT_SETTINGS.alignOffset),
		collisionPadding: first(own.collisionPadding, toast.collisionPadding, DEFAULT_SETTINGS.collisionPadding),
		arrowPadding: first(own.arrowPadding, toast.arrowPadding, DEFAULT_SETTINGS.arrowPadding),
		sideCollision: first(own.sideCollision, toast.sideCollision, DEFAULT_SETTINGS.sideCollision),
		alignCollision: first(own.alignCollision, toast.alignCollision, DEFAULT_SETTINGS.alignCollision),
		fallbackAxisSide: first(own.fallbackAxisSide, toast.fallbackAxisSide, DEFAULT_SETTINGS.fallbackAxisSide),
	};
}

export function brnToastAnchoring(
	own: BrnToastPositionerProps,
	carried: BrnToastPositionerProps | null,
): BrnToastAnchoring | null {
	const toast = carried ?? BRN_TOAST_NO_POSITIONER_PROPS;
	const anchor = anchorOf(own.anchor, toast.anchor);
	if (anchor === null) return null;
	const disabled = first(own.disableAnchorTracking, toast.disableAnchorTracking, false);
	return { anchor, settings: brnToastFloatSettings(own, carried), tracking: !disabled };
}

function sameSettings(a: BrnFloatSettings, b: BrnFloatSettings): boolean {
	return (
		a.side === b.side &&
		a.align === b.align &&
		a.sideOffset === b.sideOffset &&
		a.alignOffset === b.alignOffset &&
		a.collisionPadding === b.collisionPadding &&
		a.arrowPadding === b.arrowPadding &&
		a.sideCollision === b.sideCollision &&
		a.alignCollision === b.alignCollision &&
		a.fallbackAxisSide === b.fallbackAxisSide
	);
}

export function brnToastSameAnchoring<Anchor>(
	a: BrnToastAnchoring<Anchor> | null,
	b: BrnToastAnchoring<Anchor> | null,
): boolean {
	if (a === null || b === null) return a === b;
	return a.anchor === b.anchor && a.tracking === b.tracking && sameSettings(a.settings, b.settings);
}
