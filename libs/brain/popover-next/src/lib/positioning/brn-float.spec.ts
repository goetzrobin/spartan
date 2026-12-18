import { computePosition } from '@floating-ui/dom';
import { brnPx } from '@spartan-ng/brain/core';
import { itemAt } from '@spartan-ng/brain/testing';
import { afterEach, describe, expect, it } from 'vitest';
import {
	type BrnFloatOptions,
	type BrnFloatRootBoundary,
	brnApplyFloat,
	brnFloatMiddleware,
	brnFloatPlacement,
	brnFloatPlatform,
} from './brn-float';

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

interface Box {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

function box(rect: Box): HTMLElement {
	const element = document.createElement('div');
	Object.assign(element.style, {
		position: 'fixed',
		left: `${rect.x}px`,
		top: `${rect.y}px`,
		width: `${rect.width}px`,
		height: `${rect.height}px`,
	});
	document.body.append(element);
	return element;
}

async function place(anchorBox: Box, changes: Partial<BrnFloatOptions> = {}, dir = 'ltr'): Promise<HTMLElement> {
	const options = { ...defaults, ...changes };
	const anchor = box(anchorBox);
	anchor.dir = dir;
	const floating = box({ x: 0, y: 0, width: 100, height: 50 });
	const result = await computePosition(anchor, floating, {
		strategy: 'fixed',
		placement: brnFloatPlacement(options),
		middleware: brnFloatMiddleware(options),
		platform: brnFloatPlatform(anchor),
	});
	brnApplyFloat(floating, result, options.naming);
	return floating;
}

function placedAt(floating: HTMLElement): readonly [string, string] {
	const match = /^translate\((.+), (.+)\)$/.exec(floating.style.transform);
	return match === null ? ['', ''] : [itemAt(match, 1, 'match'), itemAt(match, 2, 'match')];
}

async function placeByOrigin(anchorBox: Box, side: BrnFloatOptions['side'], transition: string): Promise<HTMLElement> {
	const options = { ...defaults, side };
	const anchor = box(anchorBox);
	const floating = box({ x: 0, y: 0, width: 100, height: 50 });
	floating.style.setProperty('transition', transition, 'important');
	const result = await computePosition(anchor, floating, {
		strategy: 'fixed',
		placement: brnFloatPlacement(options),
		middleware: brnFloatMiddleware(options, null, 'adaptive-origin'),
		platform: brnFloatPlatform(anchor),
	});
	brnApplyFloat(floating, result, options.naming, null, null, 'adaptive-origin');
	return floating;
}

const width = () => document.documentElement.clientWidth;
const height = () => document.documentElement.clientHeight;
const middle = { x: 200, y: 100, width: 100, height: 20 };

async function placeWithArrow(anchorBox: Box): Promise<{ floating: HTMLElement; arrowElement: HTMLElement }> {
	const anchor = box(anchorBox);
	const floating = box({ x: 0, y: 0, width: 100, height: 50 });
	const arrowElement = document.createElement('div');
	Object.assign(arrowElement.style, { width: '10px', height: '10px' });
	floating.append(arrowElement);
	const result = await computePosition(anchor, floating, {
		strategy: 'fixed',
		placement: brnFloatPlacement(defaults),
		middleware: brnFloatMiddleware(defaults, arrowElement),
		platform: brnFloatPlatform(anchor),
	});
	brnApplyFloat(floating, result, defaults.naming, arrowElement);
	return { floating, arrowElement };
}

async function clippingBoundaries(rootBoundary?: BrnFloatRootBoundary): Promise<unknown[]> {
	const options: BrnFloatOptions = { ...defaults, sideCollision: 'flip', alignCollision: 'shift' };
	const anchor = box({ x: 100, y: 100, width: 40, height: 20 });
	const floating = box({ x: 0, y: 0, width: 100, height: 50 });
	const platform = brnFloatPlatform(anchor);
	const seen: unknown[] = [];
	await computePosition(anchor, floating, {
		strategy: 'fixed',
		placement: brnFloatPlacement(options),
		middleware: brnFloatMiddleware(options, null, 'transform', rootBoundary).filter(
			(middleware) => middleware.name === 'shift',
		),
		platform: {
			...platform,
			getClippingRect(args) {
				seen.push(args.rootBoundary);
				return platform.getClippingRect.call(this, args);
			},
		},
	});
	return seen;
}

describe('brn float', () => {
	it('hands the root boundary it is given to the shift middleware, the visual viewport by default', async () => {
		expect(await clippingBoundaries('layoutViewport')).toEqual(['layoutViewport']);
		expect(await clippingBoundaries()).toEqual(['viewport']);
	});

	afterEach(() => document.body.replaceChildren());

	it('places with a transform from left 0, top 0, so the size never depends on the position', async () => {
		const floating = await place(middle);
		const { position, left, top, right, bottom, transform } = floating.style;
		expect({ position, left, top, right, bottom, transform }).toEqual({
			position: 'fixed',
			left: '0px',
			top: '0px',
			right: '',
			bottom: '',
			transform: 'translate(200px, 120px)',
		});
	});

	it('places by left and top with the adaptive origin while nothing transitions', async () => {
		const floating = await placeByOrigin(middle, 'top', '');
		const { left, top, right, bottom, transform } = floating.style;
		expect({ left, top, right, bottom, transform }).toEqual({
			left: '200px',
			top: '50px',
			right: '',
			bottom: '',
			transform: '',
		});
	});

	it('anchors a transitioning top popup from its bottom edge, and a left popup from its right edge', async () => {
		const top = await placeByOrigin(middle, 'top', 'top 1s');
		expect([top.style.left, top.style.top, top.style.bottom]).toEqual(['200px', '', `${height() - 100}px`]);
		const left = await placeByOrigin({ x: 300, y: 100, width: 20, height: 20 }, 'left', 'left 1s');
		expect([left.style.left, left.style.right, left.style.top]).toEqual(['', `${width() - 300}px`, '85px']);
	});

	it('writes data-side and data-align on the popup too', async () => {
		const anchor = box(middle);
		const floating = box({ x: 0, y: 0, width: 100, height: 50 });
		const popup = document.createElement('div');
		floating.append(popup);
		const result = await computePosition(anchor, floating, {
			strategy: 'fixed',
			placement: brnFloatPlacement(defaults),
			middleware: brnFloatMiddleware(defaults),
			platform: brnFloatPlatform(anchor),
		});
		brnApplyFloat(floating, result, defaults.naming, null, popup);
		expect([popup.dataset['side'], popup.dataset['align']]).toEqual(['bottom', 'center']);
	});

	it('centers below the anchor by default', async () => {
		const floating = await place(middle);
		expect([placedAt(floating)[0], placedAt(floating)[1], floating.dataset['side']]).toEqual([
			'200px',
			'120px',
			'bottom',
		]);
	});

	it('throws when an offset function returns something that is not a number of pixels [ng-19]', async () => {
		await expect(place(middle, { sideOffset: () => Number.NaN })).rejects.toThrow(
			'BrnPopover: the sideOffset function must return a number of pixels, got NaN.',
		);
		await expect(place(middle, { alignOffset: () => Number.POSITIVE_INFINITY })).rejects.toThrow(
			'BrnPopover: the alignOffset function must return a number of pixels, got Infinity.',
		);
	});

	it('moves away by sideOffset and along by alignOffset', async () => {
		const floating = await place(middle, { align: 'start', sideOffset: 8, alignOffset: 10 });
		expect([placedAt(floating)[0], placedAt(floating)[1]]).toEqual(['210px', '128px']);
	});

	it('moves a centred popup along by alignOffset, as Base UI does', async () => {
		const floating = await place(middle, { alignOffset: 10 });
		expect([placedAt(floating)[0], floating.dataset['align']]).toEqual(['210px', 'center']);
	});

	it('keeps alignOffset on a centred popup that flipped to the other side', async () => {
		const low = { x: 200, y: height() - 30, width: 100, height: 20 };
		const floating = await place(low, { alignOffset: 10 });
		expect([placedAt(floating)[0], floating.dataset['side']]).toEqual(['210px', 'top']);
	});

	it('shifts a centred popup back inside the collision padding when alignOffset pushes it out', async () => {
		const nearEdge = { x: 60, y: 100, width: 20, height: 20 };
		expect(placedAt(await place(nearEdge))[0]).toBe('20px');
		expect(placedAt(await place(nearEdge, { alignOffset: -30 }))[0]).toBe('5px');
	});

	it('lines up the end edges for end, and mirrors start when the trigger is in right-to-left text [old-pop-3, old-pop-4]', async () => {
		expect(placedAt(await place(middle, { align: 'end' }))[0]).toBe('200px');
		expect(placedAt(await place({ ...middle, width: 160 }, { align: 'start' }, 'rtl'))[0]).toBe('260px');
	});

	it('flips to the top when there is no room below, unless flipping is off', async () => {
		const low = { x: 200, y: height() - 30, width: 100, height: 20 };
		expect((await place(low)).dataset['side']).toBe('top');
		expect((await place(low, { sideCollision: 'none' })).dataset['side']).toBe('bottom');
	});

	it('flips the alignment when the start edge would run off the screen', async () => {
		const floating = await place({ x: width() - 60, y: 100, width: 50, height: 20 }, { align: 'start' });
		expect(floating.dataset['align']).toBe('end');
	});

	it('shifts inside the collision padding, unless alignment collisions are off', async () => {
		const edge = { x: 0, y: 100, width: 20, height: 20 };
		expect(placedAt(await place(edge))[0]).toBe('5px');
		expect(placedAt(await place(edge, { alignCollision: 'none' }))[0]).toBe('-40px');
	});

	it('writes the anchor size and grows the animation from the anchor', async () => {
		const floating = await place(middle, { sideOffset: 8 });
		expect(floating.style.getPropertyValue('--anchor-width')).toBe('100px');
		expect(floating.style.getPropertyValue('--transform-origin')).toBe('50px -8px');
		expect(Number.parseFloat(floating.style.getPropertyValue('--available-height'))).toBe(height() - 120 - 8 - 5);
	});

	it('points the arrow at the anchor and says which side it is on', async () => {
		const { arrowElement } = await placeWithArrow(middle);
		const arrowBox = arrowElement.getBoundingClientRect();
		expect(arrowBox.left + arrowBox.width / 2).toBe(middle.x + middle.width / 2);
		expect([arrowElement.style.position, arrowElement.dataset['side']]).toEqual(['absolute', 'bottom']);
		expect(arrowElement.hasAttribute('data-uncentered')).toBe(false);
	});

	it('marks the arrow uncentered when the popup shifts too far for it to reach the anchor centre', async () => {
		const { arrowElement } = await placeWithArrow({ x: 0, y: 100, width: 10, height: 20 });
		expect(arrowElement.hasAttribute('data-uncentered')).toBe(true);
	});

	it('marks the popup when its anchor has left the screen', async () => {
		expect((await place(middle)).hasAttribute('data-anchor-hidden')).toBe(false);
		expect((await place({ x: 200, y: -200, width: 100, height: 20 })).hasAttribute('data-anchor-hidden')).toBe(true);
	});
});
