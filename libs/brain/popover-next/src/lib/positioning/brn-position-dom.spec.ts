import { brnComputePosition } from './brn-position';
import { brnApplyPosition, brnReadLayout, brnWatchLayout } from './brn-position-dom';

function box(styles: Partial<CSSStyleDeclaration>): HTMLElement {
	const element = document.createElement('div');
	Object.assign(element.style, { position: 'fixed', ...styles });
	document.body.append(element);
	return element;
}

function nextFrame(): Promise<void> {
	return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

describe('brn position in the DOM', () => {
	let anchor: HTMLElement;
	let floating: HTMLElement;

	beforeEach(() => {
		anchor = box({ left: '100px', top: '100px', width: '80px', height: '30px' });
		floating = box({ width: '200px', height: '50px' });
	});

	afterEach(() => {
		anchor.remove();
		floating.remove();
	});

	it('reads the anchor rect, the floating size and the viewport', () => {
		const layout = brnReadLayout(anchor, floating, 'none', 'viewport');
		expect(layout.reference).toEqual({ x: 100, y: 100, width: 80, height: 30 });
		expect(layout.floating).toEqual({ width: 200, height: 50 });
		expect(layout.boundary).toMatchObject({ x: 0, y: 0, width: document.documentElement.clientWidth });
	});

	it('limits an element boundary to the part inside the viewport', () => {
		const panel = box({ left: '-50px', top: '20px', width: '300px', height: '400px' });
		expect(brnReadLayout(anchor, floating, 'none', panel).boundary).toEqual({ x: 0, y: 20, width: 250, height: 400 });
		panel.remove();
	});

	it('writes the position, the side and the CSS variables', () => {
		const layout = brnReadLayout(anchor, floating, 'none', 'viewport');
		const position = brnComputePosition({
			...layout,
			side: 'bottom',
			align: 'start',
			sideOffset: 4,
			alignOffset: 0,
			collisionPadding: 0,
			sideCollision: 'flip',
			alignCollision: 'flip',
			direction: 'ltr',
			arrow: 'none',
		});
		brnApplyPosition(floating, 'none', position, layout.reference);
		const rect = floating.getBoundingClientRect();
		expect([rect.x, rect.y]).toEqual([100, 134]);
		expect(floating.dataset['side']).toBe('bottom');
		expect(floating.dataset['align']).toBe('start');
		expect(floating.style.getPropertyValue('--anchor-width')).toBe('80px');
		expect(floating.hasAttribute('data-anchor-hidden')).toBe(false);
	});

	it('places the arrow along the edge it points from', () => {
		const arrow = document.createElement('div');
		Object.assign(arrow.style, { width: '10px', height: '5px' });
		floating.append(arrow);
		const layout = brnReadLayout(anchor, floating, arrow, 'viewport');
		const position = brnComputePosition({
			...layout,
			arrow: layout.arrow === 'none' ? 'none' : { ...layout.arrow, padding: 0 },
			side: 'bottom',
			align: 'start',
			sideOffset: 0,
			alignOffset: 0,
			collisionPadding: 0,
			sideCollision: 'flip',
			alignCollision: 'flip',
			direction: 'ltr',
		});
		brnApplyPosition(floating, arrow, position, layout.reference);
		expect([arrow.style.left, arrow.style.top, arrow.dataset['side']]).toEqual(['35px', '', 'bottom']);
	});

	it('calls back once per frame when the anchor moves, and stops after cleanup', async () => {
		let calls = 0;
		const stop = brnWatchLayout(anchor, floating, () => calls++);
		await nextFrame();
		calls = 0;
		window.dispatchEvent(new Event('resize'));
		window.dispatchEvent(new Event('scroll'));
		await nextFrame();
		expect(calls).toBe(1);
		stop();
		window.dispatchEvent(new Event('resize'));
		await nextFrame();
		expect(calls).toBe(1);
	});

	it('calls back when the floating element changes size', async () => {
		let calls = 0;
		const stop = brnWatchLayout(anchor, floating, () => calls++);
		await nextFrame();
		calls = 0;
		floating.style.height = '80px';
		await nextFrame();
		await nextFrame();
		expect(calls).toBeGreaterThan(0);
		stop();
	});
});
