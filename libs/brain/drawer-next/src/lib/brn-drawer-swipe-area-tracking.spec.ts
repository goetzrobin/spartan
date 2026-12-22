import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDrawerImports } from '../index';
import { pointer, step, SwipeAreaHost, touch, until } from './brn-drawer-swipe-area-testing.test';
import { find, need, settle } from './brn-drawer-testing.test';

const STILL_MS = 100;

interface ChangesHost {
	readonly changes: boolean[];
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer (openChange)="changes.push($event)">
			<div style="width: 200px; overflow-x: auto">
				<div style="width: 1000px">
					<div brnDrawerSwipeArea data-testid="swipe-area" style="height: 200px"></div>
				</div>
			</div>
		</div>
	`,
})
class SidewaysScrollerHost implements ChangesHost {
	public readonly changes: boolean[] = [];
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer (openChange)="changes.push($event)">
			<div brnDrawerSwipeArea data-testid="swipe-area" style="height: 200px">
				<div data-brn-swipe-ignore="x" style="height: 200px"></div>
			</div>
		</div>
	`,
})
class MarkedHost implements ChangesHost {
	public readonly changes: boolean[] = [];
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="shadow">
			<div brnDrawer (openChange)="changes.push($event)">
				<div brnDrawerSwipeArea data-testid="swipe-area" style="height: 200px"></div>
			</div>
		</div>
	`,
})
class SlottedHost implements ChangesHost {
	public readonly changes: boolean[] = [];
}

const IN_SIDEWAYS_SCROLLER =
	'<div style="width: 200px; overflow-x: auto"><div style="width: 1000px"><slot></slot></div></div>';
const IN_VERTICAL_SCROLLER =
	'<div style="height: 100px; overflow-y: auto"><div style="height: 1000px"><slot></slot></div></div>';
const IN_MARKER = '<div data-brn-swipe-ignore="x"><slot></slot></div>';

function slotInto(shadow: string): void {
	need('shadow').attachShadow({ mode: 'open' }).innerHTML = shadow;
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer (openChange)="changes.push($event)">
			<div brnDrawerSwipeArea data-testid="swipe-area" style="height: 200px; margin-top: 100px">
				<button type="button" data-testid="button" style="display: block; width: 100px; height: 100px">Action</button>
			</div>
		</div>
	`,
})
class ButtonHost implements ChangesHost {
	public readonly changes: boolean[] = [];
}

async function pressedButton(input: 'mouse' | 'touch') {
	const fixture = TestBed.createComponent(ButtonHost);
	await settle(fixture);
	const button = need('button');
	const at = (y: number) => ({ x: 50, y: button.getBoundingClientRect().top + y });
	if (input === 'touch') touch(button, 'touchstart', at(90));
	else pointer(button, 'pointerdown', at(90), 1, { buttons: 1 });
	await step(fixture);
	const move = async (y: number, time: number): Promise<void> => {
		if (input === 'touch') touch(button, 'touchmove', at(y));
		else pointer(button, 'pointermove', at(y), time, { buttons: 1 });
		await step(fixture);
	};
	return { button, changes: fixture.componentInstance.changes, move };
}

function secondFinger(area: HTMLElement, type: 'touchstart' | 'touchend' | 'touchcancel', firstY = 260): void {
	const first = new Touch({ identifier: 1, target: area, clientX: 10, clientY: firstY });
	const second = new Touch({ identifier: 2, target: area, clientX: 200, clientY: 300 });
	const touches = type === 'touchstart' ? [first, second] : [first];
	area.dispatchEvent(
		new TouchEvent(type, { bubbles: true, cancelable: true, composed: true, touches, changedTouches: [second] }),
	);
}

describe('BrnDrawerSwipeArea tracking, from Base UI useSwipeDismiss.ts', () => {
	let fixture: ComponentFixture<SwipeAreaHost>;
	let host: SwipeAreaHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SwipeAreaHost);
		host = fixture.componentInstance;
		host.withPopup.set(true);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function move(point: { x: number; y: number }, time: number): Promise<void> {
		pointer(need('swipe-area'), 'pointermove', point, time, { buttons: 1 });
		await settle(fixture);
	}

	it('opens on the first pixel in the opening direction', async () => {
		pointer(need('swipe-area'), 'pointerdown', { x: 10, y: 300 }, 1, { buttons: 1 });
		await move({ x: 10, y: 299 }, 17);
		expect(host.changes).toEqual([true]);
	});

	it('opens a swipe that starts sideways once it goes mainly in the opening direction', async () => {
		pointer(need('swipe-area'), 'pointerdown', { x: 10, y: 300 }, 1, { buttons: 1 });
		await move({ x: 30, y: 298 }, 17);
		expect(host.changes).toEqual([]);
		await move({ x: 30, y: 150 }, 33);
		expect(host.changes).toEqual([true]);
	});

	it.each(['touchend', 'touchcancel'] as const)(
		'restarts at a second finger, so its %s leaves the drawer open and ends the swipe',
		async (type) => {
			const area = need('swipe-area');
			touch(area, 'touchstart', { x: 10, y: 300 });
			await step(fixture);
			touch(area, 'touchmove', { x: 10, y: 260 });
			await settle(fixture);
			expect(host.changes).toEqual([true]);

			await new Promise((resolve) => setTimeout(resolve, STILL_MS));
			secondFinger(area, 'touchstart');
			await step(fixture);
			secondFinger(area, type);
			await settle(fixture);
			expect(host.changes).toEqual([true]);
			expect(area).not.toHaveAttribute('data-swiping');
		},
	);

	it('opens and closes at one short move without a held button', async () => {
		const area = need('swipe-area');
		pointer(area, 'pointerdown', { x: 10, y: 300 }, 1, { buttons: 1 });
		await settle(fixture);
		pointer(area, 'pointermove', { x: 10, y: 290 }, 1000, { buttons: 0 });
		await until(fixture, () => find('popup') === null);
		expect(host.changes).toEqual([true, false]);
	});

	it('decides a release from the last move, not from where the pointer was let go', async () => {
		pointer(need('swipe-area'), 'pointerdown', { x: 10, y: 300 }, 1, { buttons: 1 });
		await move({ x: 10, y: 299 }, 100);
		await move({ x: 10, y: 260 }, 1000);
		pointer(need('swipe-area'), 'pointerup', { x: 10, y: 100 }, 2000, { buttons: 0 });
		await until(fixture, () => find('popup') === null);
		expect(host.changes).toEqual([true, false]);
	});
});

async function up(area: HTMLElement, fixture: ComponentFixture<unknown>): Promise<void> {
	touch(area, 'touchstart', { x: 50, y: 90 });
	await step(fixture);
	touch(area, 'touchmove', { x: 50, y: 20 });
	await step(fixture);
}

async function sidewaysThenUp(area: HTMLElement, fixture: ComponentFixture<unknown>): Promise<void> {
	touch(area, 'touchstart', { x: 100, y: 180 });
	await step(fixture);
	expect(area).not.toHaveAttribute('data-swiping');
	touch(area, 'touchmove', { x: 80, y: 178 });
	await step(fixture);
	touch(area, 'touchmove', { x: 80, y: 20 });
	await step(fixture);
	touch(area, 'touchend', { x: 80, y: 20 });
	await settle(fixture);
}

describe('BrnDrawerSwipeArea touches that the browser may take, from Base UI useSwipeDismiss.ts', () => {
	async function expectSidewaysLost(fixture: ComponentFixture<ChangesHost>): Promise<void> {
		const area = need('swipe-area');
		await sidewaysThenUp(area, fixture);
		expect(fixture.componentInstance.changes).toEqual([]);
		await up(area, fixture);
		expect(fixture.componentInstance.changes).toEqual([true]);
	}

	it.each([
		{ name: 'in a sideways scroller', host: SidewaysScrollerHost },
		{ name: 'over a cross-axis ignore marker', host: MarkedHost },
	])('leaves a touch $name to the browser once it has gone sideways', async ({ host }) => {
		const fixture = TestBed.createComponent<ChangesHost>(host);
		await settle(fixture);
		await expectSidewaysLost(fixture);
	});

	it.each([
		{ name: 'a sideways scroller', shadow: IN_SIDEWAYS_SCROLLER },
		{ name: 'an ignore marker', shadow: IN_MARKER },
	])('does the same when the area is slotted into $name of a shadow root', async ({ shadow }) => {
		const fixture = TestBed.createComponent(SlottedHost);
		await settle(fixture);
		slotInto(shadow);
		await expectSidewaysLost(fixture);
	});

	it('marks such a touch as swiping only once it goes in the opening direction', async () => {
		const fixture = TestBed.createComponent(SidewaysScrollerHost);
		await settle(fixture);
		const area = need('swipe-area');
		touch(area, 'touchstart', { x: 100, y: 180 });
		await step(fixture);
		touch(area, 'touchmove', { x: 100, y: 175 });
		await step(fixture);
		expect(area).not.toHaveAttribute('data-swiping');
		touch(area, 'touchmove', { x: 100, y: 174 });
		await step(fixture);
		expect(area).toHaveAttribute('data-swiping', '');
		expect(fixture.componentInstance.changes).toEqual([true]);
	});

	it('goes on with the running swipe when a second finger would have to wait', async () => {
		const fixture = TestBed.createComponent(SidewaysScrollerHost);
		await settle(fixture);
		const area = need('swipe-area');
		touch(area, 'touchstart', { x: 10, y: 180 });
		await step(fixture);
		touch(area, 'touchmove', { x: 10, y: 160 });
		await settle(fixture);
		expect(fixture.componentInstance.changes).toEqual([true]);

		await new Promise((resolve) => setTimeout(resolve, STILL_MS));
		secondFinger(area, 'touchstart', 160);
		await step(fixture);
		secondFinger(area, 'touchend', 160);
		await settle(fixture);
		expect(fixture.componentInstance.changes).toEqual([true, false]);
	});

	it('waits for the edge of a scroller that a shadow root puts around the area', async () => {
		const fixture = TestBed.createComponent(SlottedHost);
		await settle(fixture);
		slotInto(IN_VERTICAL_SCROLLER);
		const area = need('swipe-area');
		await up(area, fixture);
		expect(area).not.toHaveAttribute('data-swiping');
		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it.each(['mouse', 'touch'] as const)('does not start a %s swipe on a button inside the area', async (input) => {
		const { button, changes, move } = await pressedButton(input);
		await move(20, 17);
		expect(changes).toEqual([]);
		expect(button.parentElement).not.toHaveAttribute('data-swiping');
	});

	it('starts a touch that was pressed on a button once it leaves the button, with the travel since the press', async () => {
		const { button, changes, move } = await pressedButton('touch');
		await move(20, 17);
		await move(-20, 33);
		expect(button.parentElement).toHaveAttribute('data-swiping', '');
		expect(changes).toEqual([true]);
	});

	it('starts a mouse swipe that was pressed on a button where it leaves the button, and captures it only then', async () => {
		const { button, changes, move } = await pressedButton('mouse');
		const area = need('swipe-area');
		const capture = vi.spyOn(area, 'setPointerCapture');
		await move(20, 17);
		expect(capture).not.toHaveBeenCalled();
		await move(-20, 33);
		expect(button.parentElement).toHaveAttribute('data-swiping', '');
		expect(capture).toHaveBeenCalledWith(1);
		expect(changes).toEqual([]);
		await move(-21, 49);
		expect(changes).toEqual([true]);
	});

	it('forgets a mouse press on a button when a move is prevented before the swipe starts', async () => {
		const { button, changes, move } = await pressedButton('mouse');
		button.addEventListener('pointermove', (event) => event.preventDefault(), { once: true });
		await move(20, 17);
		await move(-20, 33);
		await move(-60, 49);
		expect(changes).toEqual([]);
	});
});
