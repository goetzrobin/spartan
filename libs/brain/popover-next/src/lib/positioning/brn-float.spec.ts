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
	brnApplyFloat(floating, result);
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
	brnApplyFloat(floating, result, arrowElement);
	return { floating, arrowElement };
}

describe('brn float', () => {
	afterEach(() => document.body.replaceChildren());

	it('centers below the anchor by default', async () => {
		const floating = await place(middle);
		expect([floating.style.left, floating.style.top, floating.dataset['side']]).toEqual(['200px', '120px', 'bottom']);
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
		expect([floating.style.left, floating.style.top]).toEqual(['210px', '128px']);
	});

	it('moves a centred popup along by alignOffset, as Base UI does', async () => {
		const floating = await place(middle, { alignOffset: 10 });
		expect([floating.style.left, floating.dataset['align']]).toEqual(['210px', 'center']);
	});

	it('keeps alignOffset on a centred popup that flipped to the other side', async () => {
		const low = { x: 200, y: height() - 30, width: 100, height: 20 };
		const floating = await place(low, { alignOffset: 10 });
		expect([floating.style.left, floating.dataset['side']]).toEqual(['210px', 'top']);
	});

	it('shifts a centred popup back inside the collision padding when alignOffset pushes it out', async () => {
		const nearEdge = { x: 60, y: 100, width: 20, height: 20 };
		expect((await place(nearEdge)).style.left).toBe('20px');
		expect((await place(nearEdge, { alignOffset: -30 })).style.left).toBe('5px');
	});

	it('lines up the end edges for end, and mirrors start when the trigger is in right-to-left text [old-pop-3, old-pop-4]', async () => {
		expect((await place(middle, { align: 'end' })).style.left).toBe('200px');
		expect((await place({ ...middle, width: 160 }, { align: 'start' }, 'rtl')).style.left).toBe('260px');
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
		expect((await place(edge)).style.left).toBe('5px');
		expect((await place(edge, { alignCollision: 'none' })).style.left).toBe('-40px');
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
