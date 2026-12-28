import { TestBed } from '@angular/core/testing';
import {
	type BrnOverlayPressMoment,
	type BrnOverlayPressPolicy,
	brnDragPressPolicy,
} from '../model/brn-overlay-press-policy';
import { brnReleasedWithin } from './brn-overlay-press';
import type { BrnOverlayMembership, BrnOverlayRegistration } from './brn-overlay-registration';
import { BrnOverlayTree } from './brn-overlay-tree';

const SLOPPY: BrnOverlayPressPolicy = { mouse: 'sloppy', touch: 'sloppy' };
const INTENTIONAL: BrnOverlayPressPolicy = { mouse: 'intentional', touch: 'intentional' };

describe('an overlay with a press policy', () => {
	let tree: BrnOverlayTree;
	let outside: HTMLElement;
	let popup: HTMLElement;
	let backdrop: HTMLElement;
	let causes: Event[];
	let moments: BrnOverlayPressMoment[];
	let member: BrnOverlayMembership;
	let registration: BrnOverlayRegistration;

	beforeEach(() => {
		tree = TestBed.inject(BrnOverlayTree);
		[outside, popup, backdrop] = ['p', 'div', 'div'].map((tag) =>
			document.body.appendChild(document.createElement(tag)),
		) as [HTMLElement, HTMLElement, HTMLElement];
		causes = [];
		moments = [];
	});

	afterEach(() => {
		member.leave();
		vi.useRealTimers();
		for (const node of [outside, popup, backdrop]) node.remove();
	});

	function register(policy: BrnOverlayPressPolicy, cover: Element | null = null): void {
		registration = {
			elements: () => [popup],
			pressOnly: () => [],
			popup: () => popup,
			backdrop: () => cover,
			opener: () => null,
			origin: () => null,
			holdsFocus: () => false,
			kind: () => 'popup',
			roots: () => [],
			takesOutsidePress: () => true,
			pressPolicy: () => policy,
			watchesCloseRequests: () => false,
			onOutsidePress: (_press, cause, moment) => {
				causes.push(cause);
				moments.push(moment);
			},
			onEscape: () => ({ dismissed: false, propagation: 'allowed' }),
			onFocusOut: () => undefined,
		};
		member = tree.register(registration);
	}

	it('counts a release on an element that is inside for the press only as a release within', () => {
		register(INTENTIONAL);
		const withChips = { ...registration, pressOnly: () => [outside] };
		expect(brnReleasedWithin([registration], [outside])).toEqual([]);
		expect(brnReleasedWithin([withChips], [outside])).toEqual([withChips]);
	});

	const closedBy = () => causes.map(({ type }) => type);

	function mouse(target: Element, type: string, pointerType: 'mouse' | 'pen' | 'touch' = 'mouse'): void {
		const init = { bubbles: true, composed: true, detail: type === 'click' ? 1 : 0 };
		target.dispatchEvent(
			type.startsWith('pointer') ? new PointerEvent(type, { ...init, pointerType }) : new MouseEvent(type, init),
		);
	}

	function touch(target: Element, type: 'touchstart' | 'touchmove' | 'touchend', clientX: number, left = 0): void {
		const point = new Touch({ identifier: 1, target, clientX, clientY: 0 });
		const other = new Touch({ identifier: 2, target, clientX, clientY: 0 });
		const touches = type === 'touchend' ? Array.from({ length: left }, () => other) : [point];
		target.dispatchEvent(new TouchEvent(type, { bubbles: true, composed: true, touches, changedTouches: [point] }));
	}

	function click(target: Element, pointerType: 'mouse' | 'pen' = 'mouse'): void {
		mouse(target, 'pointerdown', pointerType);
		mouse(target, 'mousedown');
		mouse(target, 'pointerup', pointerType);
		mouse(target, 'mouseup');
		mouse(target, 'click');
	}

	it.each(['mouse', 'pen'] as const)('sloppy: closes on the pointerdown of a %s and on nothing after it', (type) => {
		register(SLOPPY);
		click(outside, type);
		expect(closedBy()).toEqual(['pointerdown']);
	});

	it('says at which moment of the press it closes', () => {
		register(SLOPPY);
		click(outside);
		expect(moments).toEqual(['press']);
		mouse(outside, 'pointerdown', 'touch');
		touch(outside, 'touchstart', 0);
		touch(outside, 'touchmove', 12);
		expect(moments).toEqual(['press', 'drag']);
		touch(outside, 'touchend', 12);
		touch(outside, 'touchstart', 0);
		touch(outside, 'touchmove', 6);
		touch(outside, 'touchend', 6);
		expect(moments).toEqual(['press', 'drag', 'lift']);
		member.leave();
		register(SLOPPY);
		mouse(outside, 'pointerdown', 'touch');
		touch(outside, 'touchstart', 0);
		mouse(outside, 'pointerup', 'touch');
		touch(outside, 'touchend', 0);
		mouse(outside, 'mousedown');
		expect(moments).toEqual(['press', 'drag', 'lift', 'tap']);
		member.leave();
		register(INTENTIONAL);
		click(outside);
		expect(moments).toEqual(['press', 'drag', 'lift', 'tap', 'click']);
	});

	it('sloppy: ignores a press inside and every click', () => {
		register(SLOPPY);
		click(popup);
		mouse(outside, 'click');
		outside.click();
		expect(closedBy()).toEqual([]);
	});

	it('intentional: closes on the click, for a mouse and for a tap, and never on a drag or a lift', () => {
		register(INTENTIONAL);
		click(outside);
		expect(closedBy()).toEqual(['click']);
		mouse(outside, 'pointerdown', 'touch');
		touch(outside, 'touchstart', 0);
		touch(outside, 'touchmove', 6);
		touch(outside, 'touchend', 6);
		touch(outside, 'touchstart', 0);
		touch(outside, 'touchmove', 12);
		mouse(outside, 'mousedown');
		expect(closedBy()).toEqual(['click']);
		mouse(outside, 'click');
		expect(closedBy()).toEqual(['click', 'click']);
	});

	it.each([
		{ distance: 12, closes: ['touchmove'] },
		{ distance: 6, closes: ['touchend'] },
		{ distance: 5, closes: [] },
	])('sloppy: a touch that moves $distance px and ends closes on $closes', ({ distance, closes }) => {
		register(SLOPPY);
		touch(outside, 'touchstart', 0);
		touch(outside, 'touchmove', distance);
		touch(outside, 'touchend', distance);
		expect(closedBy()).toEqual(closes);
	});

	it('sloppy: a drag closes also beside a backdrop, which the policy decides and not the backdrop', () => {
		register(SLOPPY, backdrop);
		touch(backdrop, 'touchstart', 0);
		touch(backdrop, 'touchmove', 12);
		expect(closedBy()).toEqual(['touchmove']);
	});

	it('sloppy: a tap closes on its mousedown, not on its pointerdown and not again on its click', () => {
		register(SLOPPY);
		mouse(outside, 'pointerdown', 'touch');
		touch(outside, 'touchstart', 0);
		mouse(outside, 'pointerup', 'touch');
		touch(outside, 'touchend', 0);
		expect(closedBy()).toEqual([]);
		mouse(outside, 'mousedown');
		mouse(outside, 'mouseup');
		mouse(outside, 'click');
		expect(closedBy()).toEqual(['mousedown']);
	});

	it.each([
		{ held: 999, closes: ['mousedown'] },
		{ held: 1000, closes: [] },
	])('sloppy: a mousedown $held ms into a touch closes on $closes', ({ held, closes }) => {
		vi.useFakeTimers();
		register(SLOPPY);
		touch(outside, 'touchstart', 0);
		vi.advanceTimersByTime(held);
		mouse(outside, 'mousedown');
		expect(closedBy()).toEqual(closes);
	});

	it('sloppy: a mousedown after the lift closes also when the touch lasted 1000 ms', () => {
		vi.useFakeTimers();
		register(SLOPPY);
		touch(outside, 'touchstart', 0);
		vi.advanceTimersByTime(1000);
		touch(outside, 'touchend', 0);
		mouse(outside, 'mousedown');
		expect(closedBy()).toEqual(['mousedown']);
	});

	it('sloppy: a pen that also fires touch events follows the policy for touch', () => {
		register({ mouse: 'sloppy', touch: 'intentional' });
		mouse(outside, 'pointerdown', 'pen');
		expect(closedBy()).toEqual(['pointerdown']);
		touch(outside, 'touchstart', 0);
		touch(outside, 'touchend', 0);
		mouse(outside, 'mousedown');
		mouse(outside, 'click');
		expect(closedBy()).toEqual(['pointerdown', 'click']);
	});

	it('removes every listener it added when the last overlay leaves', () => {
		const added = vi.spyOn(document, 'addEventListener');
		const removed = vi.spyOn(document, 'removeEventListener');
		register(SLOPPY);
		member.leave();
		const listed = (calls: readonly (readonly unknown[])[]) =>
			calls.map(([type, listener, options]) => [type, listener, options]);
		const [on, off] = [listed(added.mock.calls), listed(removed.mock.calls)];
		added.mockRestore();
		removed.mockRestore();
		expect(on).toHaveLength(11);
		expect(off).toEqual(on);
	});

	it('sloppy: a touch that ends while another finger stays down closes nothing', () => {
		register(SLOPPY);
		touch(outside, 'touchstart', 0);
		touch(outside, 'touchmove', 6);
		touch(outside, 'touchend', 6, 1);
		mouse(outside, 'mousedown');
		expect(closedBy()).toEqual([]);
	});

	it('sloppy: a touch that began before the overlay reopened closes nothing', () => {
		const other = tree.register({
			elements: () => [backdrop],
			pressOnly: () => [],
			opener: () => null,
			origin: () => null,
			holdsFocus: () => false,
			kind: () => 'popup',
			roots: () => [],
			takesOutsidePress: () => false,
			pressPolicy: () => SLOPPY,
			watchesCloseRequests: () => false,
			onOutsidePress: () => undefined,
			onEscape: () => ({ dismissed: false, propagation: 'allowed' }),
			onFocusOut: () => undefined,
		});
		register(SLOPPY);
		touch(outside, 'touchstart', 0);
		touch(outside, 'touchmove', 6);
		member.leave();
		member = tree.register(registration);
		touch(outside, 'touchend', 6);
		expect(closedBy()).toEqual([]);
		other.leave();
	});

	it('drag: closes on the click and on a touch drag, not on a lift or the mousedown of a tap', () => {
		register(brnDragPressPolicy('none'));
		mouse(outside, 'pointerdown', 'touch');
		touch(outside, 'touchstart', 0);
		touch(outside, 'touchmove', 6);
		touch(outside, 'touchend', 6);
		mouse(outside, 'mousedown');
		expect(closedBy()).toEqual([]);
		mouse(outside, 'click');
		touch(outside, 'touchstart', 0);
		touch(outside, 'touchmove', 12);
		expect(closedBy()).toEqual(['click', 'touchmove']);
	});

	it('listens for touches passively, so the browser never waits for it before it scrolls', () => {
		const added = vi.spyOn(document, 'addEventListener');
		register(SLOPPY);
		const touches = added.mock.calls.filter(([type]) => type.startsWith('touch'));
		added.mockRestore();
		expect(touches.map(([type]) => type).sort()).toEqual(['touchend', 'touchmove', 'touchstart']);
		for (const [, , options] of touches) expect(options).toMatchObject({ passive: true });
	});

	describe('with a second overlay above it', () => {
		let innerPopup: HTMLElement;
		let innerBackdrop: HTMLElement;
		let inner: BrnOverlayMembership;
		let innerCauses: string[];

		function registerInner(policy: BrnOverlayPressPolicy): void {
			inner = tree.register({
				...registration,
				elements: () => [innerPopup],
				pressOnly: () => [],
				popup: () => innerPopup,
				backdrop: () => innerBackdrop,
				pressPolicy: () => policy,
				onOutsidePress: (_press, cause) => {
					innerCauses.push(cause.type);
				},
			});
		}

		beforeEach(() => {
			innerCauses = [];
			[innerPopup, innerBackdrop] = ['div', 'div'].map((tag) =>
				document.body.appendChild(document.createElement(tag)),
			) as [HTMLElement, HTMLElement];
		});

		afterEach(() => {
			inner.leave();
			innerPopup.remove();
			innerBackdrop.remove();
		});

		it.each([
			{ gesture: 'drag', to: 12, closes: 'touchmove' },
			{ gesture: 'lift after a short move', to: 6, closes: 'touchend' },
		])('sloppy: a $gesture on the backdrop of the inner one closes only the inner one', ({ to, closes }) => {
			register(SLOPPY, backdrop);
			registerInner(SLOPPY);
			touch(innerBackdrop, 'touchstart', 0);
			touch(innerBackdrop, 'touchmove', to);
			touch(innerBackdrop, 'touchend', to);
			expect(innerCauses).toEqual([closes]);
			expect(closedBy()).toEqual([]);
		});

		it('drag: a drag on the backdrop of the inner one closes neither', () => {
			register(brnDragPressPolicy('none'));
			registerInner(brnDragPressPolicy('backdrop'));
			touch(innerBackdrop, 'touchstart', 0);
			touch(innerBackdrop, 'touchmove', 12);
			expect([innerCauses, closedBy()]).toEqual([[], []]);
			touch(outside, 'touchstart', 0);
			touch(outside, 'touchmove', 12);
			expect([innerCauses, closedBy()]).toEqual([[], ['touchmove']]);
		});

		it.each([SLOPPY, INTENTIONAL])(
			'drag: an overlay that reopened during a touch stays open, whatever the policy of the other is',
			(other) => {
				register(brnDragPressPolicy('none'));
				registerInner(other);
				touch(outside, 'touchstart', 0);
				member.leave();
				member = tree.register(registration);
				touch(outside, 'touchmove', 12);
				expect(innerCauses).toEqual(other === SLOPPY ? ['touchmove'] : []);
				expect(closedBy()).toEqual([]);
			},
		);
	});
});
