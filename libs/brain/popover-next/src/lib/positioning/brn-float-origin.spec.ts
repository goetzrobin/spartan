import { computePosition } from '@floating-ui/dom';
import { brnPx } from '@spartan-ng/brain/core';
import { afterEach, describe, expect, it } from 'vitest';
import {
	type BrnFloatOptions,
	brnApplyFloat,
	brnFloatMiddleware,
	brnFloatPlacement,
	brnFloatPlatform,
} from './brn-float';

const POPUP = { width: 52, height: 24 };
const ANCHOR = { width: 72, height: 36 };
const ARROW_SIZE = 10;

const defaults: BrnFloatOptions = {
	side: 'bottom',
	align: 'center',
	sideOffset: 0,
	alignOffset: 0,
	collisionPadding: brnPx(5),
	sideCollision: 'flip',
	alignCollision: 'flip',
	fallbackAxisSide: 'none',
	arrowPadding: brnPx(5),
	naming: { requested: 'bottom', rtl: false },
};

type Edge = { left: number } | { right: number };
type Rise = { top: number } | { bottom: number };

interface OriginCase {
	readonly name: string;
	readonly at: Edge & Rise;
	readonly anchor?: { width: number; height: number };
	readonly popup?: { width: number; height: number };
	readonly options?: Partial<BrnFloatOptions>;
	readonly anchorDir?: 'ltr' | 'rtl';
	readonly popupDir?: 'ltr' | 'rtl';
	readonly arrow?: boolean;
	readonly origin: (placed: Placed) => string;
	readonly check?: (placed: Placed) => void;
}

interface Placed {
	readonly anchor: DOMRect;
	readonly popup: DOMRect;
	readonly align: string | undefined;
}

function fixedBox(size: { width: number; height: number }, at: Edge & Rise): HTMLElement {
	const element = document.createElement('div');
	element.style.position = 'fixed';
	element.style.width = `${size.width}px`;
	element.style.height = `${size.height}px`;
	if ('left' in at) element.style.left = `${at.left}px`;
	if ('right' in at) element.style.right = `${at.right}px`;
	if ('top' in at) element.style.top = `${at.top}px`;
	if ('bottom' in at) element.style.bottom = `${at.bottom}px`;
	document.body.append(element);
	return element;
}

async function place(test: OriginCase): Promise<{ placed: Placed; origin: string }> {
	const options = { ...defaults, ...test.options };
	const anchor = fixedBox(test.anchor ?? ANCHOR, test.at);
	anchor.dir = test.anchorDir ?? 'ltr';
	const floating = fixedBox(test.popup ?? POPUP, { left: 0, top: 0 });
	floating.dir = test.popupDir ?? 'ltr';
	const arrowElement = test.arrow === true ? document.createElement('div') : null;
	if (arrowElement !== null) {
		arrowElement.style.width = `${ARROW_SIZE}px`;
		arrowElement.style.height = `${ARROW_SIZE}px`;
		floating.append(arrowElement);
	}
	const result = await computePosition(anchor, floating, {
		strategy: 'fixed',
		placement: brnFloatPlacement(options),
		middleware: brnFloatMiddleware(options, arrowElement),
		platform: brnFloatPlatform(anchor),
	});
	brnApplyFloat(floating, result, options.naming, arrowElement);
	return {
		placed: {
			anchor: anchor.getBoundingClientRect(),
			popup: floating.getBoundingClientRect(),
			align: floating.dataset['align'],
		},
		origin: floating.style.getPropertyValue('--transform-origin'),
	};
}

const cases: readonly OriginCase[] = [
	{
		name: 'points to the anchor center for center alignment',
		at: { left: 50, top: 50 },
		origin: () => `${POPUP.width / 2}px 0px`,
	},
	{
		name: 'points to the popup start edge for start alignment',
		at: { left: 50, top: 50 },
		options: { align: 'start' },
		origin: () => '0% 0px',
	},
	{
		name: 'points to the popup logical start edge for start alignment in RTL',
		at: { left: 50, top: 50 },
		options: { align: 'start' },
		anchorDir: 'rtl',
		popupDir: 'rtl',
		origin: () => '100% 0px',
	},
	{
		name: 'uses the floating element direction for RTL alignment',
		at: { left: 50, top: 50 },
		options: { align: 'start' },
		popupDir: 'rtl',
		origin: () => '100% 0px',
	},
	{
		name: 'points to the popup end edge for end alignment',
		at: { left: 50, top: 50 },
		options: { align: 'end' },
		origin: () => '100% 0px',
	},
	{
		name: 'points to the popup logical end edge for end alignment in RTL',
		at: { left: 50, top: 50 },
		options: { align: 'end' },
		anchorDir: 'rtl',
		popupDir: 'rtl',
		origin: () => '0% 0px',
	},
	{
		name: 'places the side coordinate first for horizontal sides',
		at: { left: 50, top: 50 },
		options: { side: 'right', align: 'start' },
		origin: () => '0px 0%',
	},
	{
		name: 'points to the popup end edge for horizontal end alignment',
		at: { left: 200, top: 50 },
		options: { side: 'left', align: 'end', sideOffset: 7 },
		origin: () => 'calc(100% + 7px) 100%',
	},
	{
		name: 'accounts for sideOffset',
		at: { left: 50, top: 50 },
		options: { align: 'start', sideOffset: 7 },
		origin: () => '0% -7px',
	},
	{
		name: 'accounts for sideOffset on top side',
		at: { left: 50, top: 200 },
		options: { side: 'top', align: 'start', sideOffset: 7 },
		origin: () => '0% calc(100% + 7px)',
	},
	{
		name: 'keeps the popup start edge as the origin with alignOffset',
		at: { left: 50, top: 50 },
		options: { align: 'start', alignOffset: 7 },
		origin: () => '0% 0px',
		check: ({ anchor, popup }) => expect(popup.left - anchor.left).toBe(7),
	},
	{
		name: 'does not let the virtual arrow displace the popup on a narrow anchor',
		at: { left: 50, top: 50 },
		anchor: { width: 2, height: 20 },
		options: { align: 'start' },
		origin: () => '0% 0px',
		check: ({ anchor, popup }) => expect(popup.left).toBe(anchor.left),
	},
	{
		name: 'points to the flipped edge when the alignment flips',
		at: { right: 4, top: 50 },
		popup: { width: 240, height: POPUP.height },
		options: { align: 'start', alignCollision: 'flip' },
		origin: () => '100% 0px',
		check: ({ align }) => expect(align).toBe('end'),
	},
	{
		name: 'keeps the popup start edge as the origin for a 1px cross-axis shift',
		at: { right: POPUP.width - 1 - ANCHOR.width, top: 50 },
		options: { align: 'start', alignCollision: 'shift', collisionPadding: brnPx(0) },
		origin: () => '0% 0px',
		check: ({ anchor, popup }) => expect(Math.round(popup.left - anchor.left)).toBe(-1),
	},
	{
		name: 'points to the anchor center when start alignment is shifted on the cross axis',
		at: { right: 10, top: 50 },
		popup: { width: 240, height: POPUP.height },
		options: { align: 'start', alignCollision: 'shift' },
		origin: ({ anchor, popup }) => `${anchor.x + ANCHOR.width / 2 - popup.x}px 0px`,
		check: ({ anchor, popup }) => expect(popup.left).toBeLessThan(anchor.left),
	},
	{
		name: 'points to the anchor center when end alignment is shifted on the cross axis',
		at: { left: 10, top: 50 },
		popup: { width: 240, height: POPUP.height },
		options: { align: 'end', alignCollision: 'shift' },
		origin: ({ anchor, popup }) => `${anchor.x + ANCHOR.width / 2 - popup.x}px 0px`,
		check: ({ anchor, popup }) => expect(popup.right).toBeGreaterThan(anchor.right),
	},
	{
		name: 'points to the anchor center when horizontal alignment is shifted on the cross axis',
		at: { left: 50, bottom: 10 },
		popup: { width: POPUP.width, height: 120 },
		options: { side: 'right', align: 'start', alignCollision: 'shift' },
		origin: ({ anchor, popup }) => `0px ${anchor.y + ANCHOR.height / 2 - popup.y}px`,
		check: ({ anchor, popup }) => expect(popup.top).toBeLessThan(anchor.top),
	},
	{
		name: 'points to the arrow when present regardless of alignment',
		at: { left: 50, top: 50 },
		options: { align: 'start' },
		arrow: true,
		origin: () => `${ANCHOR.width / 2}px 0px`,
	},
	{
		name: 'points to the anchor center when the popup is shifted to overlap the anchor',
		at: { left: 50, bottom: 10 },
		options: { sideCollision: 'shift' },
		origin: ({ anchor, popup }) => `${POPUP.width / 2}px ${anchor.y + ANCHOR.height / 2 - popup.y}px`,
		check: ({ anchor, popup }) => expect(popup.top).toBeLessThan(anchor.bottom),
	},
];

describe('brn float, --transform-origin', () => {
	afterEach(() => document.body.replaceChildren());

	it.each(cases)('$name [positioner-8-22]', async (test) => {
		const { placed, origin } = await place(test);
		test.check?.(placed);
		expect(origin).toBe(test.origin(placed));
	});
});
