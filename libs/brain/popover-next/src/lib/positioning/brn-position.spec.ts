import type { BrnRect } from './brn-placement';
import { type BrnPositionInput, brnComputePosition } from './brn-position';

const screen: BrnRect = { x: 0, y: 0, width: 1000, height: 800 };
const button: BrnRect = { x: 450, y: 300, width: 100, height: 40 };

function position(overrides: Partial<BrnPositionInput> = {}) {
	return brnComputePosition({
		reference: button,
		floating: { width: 200, height: 100 },
		boundary: screen,
		side: 'bottom',
		align: 'center',
		sideOffset: 0,
		alignOffset: 0,
		collisionPadding: 0,
		sideCollision: 'flip',
		alignCollision: 'flip',
		direction: 'ltr',
		arrow: 'none',
		...overrides,
	});
}

describe('brnComputePosition', () => {
	it('centers below the anchor by default', () => {
		const result = position();
		expect([result.x, result.y, result.side, result.align]).toEqual([400, 340, 'bottom', 'center']);
	});

	it('places on each side', () => {
		expect(position({ side: 'top' })).toMatchObject({ x: 400, y: 200 });
		expect(position({ side: 'left' })).toMatchObject({ x: 250, y: 270 });
		expect(position({ side: 'right' })).toMatchObject({ x: 550, y: 270 });
	});

	it('lines up the start or end edge with the anchor', () => {
		expect(position({ align: 'start' }).x).toBe(450);
		expect(position({ align: 'end' }).x).toBe(350);
	});

	it('mirrors start and end in right-to-left layouts on top and bottom only', () => {
		expect(position({ align: 'start', direction: 'rtl' }).x).toBe(350);
		expect(position({ side: 'right', align: 'start', direction: 'rtl' }).y).toBe(300);
	});

	it('moves away from the anchor by sideOffset', () => {
		expect(position({ sideOffset: 8 }).y).toBe(348);
		expect(position({ side: 'top', sideOffset: 8 }).y).toBe(192);
	});

	it('moves alignOffset toward the inside of an end alignment, so it mirrors start', () => {
		expect(position({ align: 'start', alignOffset: 10 }).x).toBe(460);
		expect(position({ align: 'end', alignOffset: 10 }).x).toBe(340);
	});

	it('flips to the other side when the chosen side has no room', () => {
		const result = position({ reference: { x: 450, y: 720, width: 100, height: 40 } });
		expect([result.side, result.y]).toEqual(['top', 620]);
	});

	it('stays on the chosen side when flipping is off, even if it overflows', () => {
		const result = position({ reference: { x: 450, y: 720, width: 100, height: 40 }, sideCollision: 'none' });
		expect(result.side).toBe('bottom');
	});

	it('flips the alignment when the start edge would run off the screen', () => {
		const result = position({ reference: { x: 880, y: 300, width: 100, height: 40 }, align: 'start' });
		expect([result.align, result.x]).toEqual(['end', 780]);
	});

	it('keeps the side that fits when no placement fits entirely', () => {
		const result = position({
			reference: { x: 0, y: 720, width: 1000, height: 40 },
			floating: { width: 1200, height: 100 },
		});
		expect(result.side).toBe('top');
	});

	it('shifts along the edge to stay inside the collision padding', () => {
		const result = position({ reference: { x: 0, y: 300, width: 40, height: 40 }, collisionPadding: 10 });
		expect(result.x).toBe(10);
	});

	it('never shifts so far that it stops touching the anchor', () => {
		const result = position({ reference: { x: -100, y: 300, width: 40, height: 40 }, alignCollision: 'shift' });
		expect(result.x).toBe(-60);
	});

	it('does not move at all when alignment collisions are off', () => {
		const result = position({ reference: { x: 0, y: 300, width: 40, height: 40 }, alignCollision: 'none' });
		expect(result.x).toBe(-80);
	});

	it('points the arrow at the middle of the anchor', () => {
		const result = position({ arrow: { width: 10, height: 5, padding: 0 } });
		expect(result.arrowOffset).toBe(95);
	});

	it('keeps the arrow inside its padding when the popover has shifted', () => {
		const result = position({
			reference: { x: 0, y: 300, width: 20, height: 40 },
			collisionPadding: 0,
			arrow: { width: 10, height: 5, padding: 12 },
		});
		expect(result.arrowOffset).toBe(12);
	});

	it('reports no arrow offset without an arrow', () => {
		expect(position().arrowOffset).toBe('none');
	});

	it('reports the space left on the chosen side', () => {
		const result = position({ sideOffset: 10, collisionPadding: 20 });
		expect([result.availableWidth, result.availableHeight]).toEqual([960, 430]);
	});

	it('grows the animation from the anchor', () => {
		expect(position({ sideOffset: 4 }).transformOrigin).toEqual({ x: 100, y: -4 });
		expect(position({ side: 'top', sideOffset: 4 }).transformOrigin).toEqual({ x: 100, y: 104 });
	});

	it('reports when the anchor has left the boundary', () => {
		expect(position().anchorHidden).toBe(false);
		expect(position({ reference: { x: 450, y: -60, width: 100, height: 40 } }).anchorHidden).toBe(true);
	});
});
