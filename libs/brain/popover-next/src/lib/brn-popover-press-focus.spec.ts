import { ChangeDetectionStrategy, Component, Directive, inject, input, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
import { type BrnFinalFocus, BrnPopover, BrnPopoverImports } from '../index';
import { find, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Directive({ selector: '[returnsLostFocus]' })
class ReturnsLostFocus {
	public readonly returnsLostFocus = input.required<boolean>();

	constructor() {
		inject(BrnPopover).behavior.add({
			finalFocus: () => ({ kind: 'trigger', when: this.returnsLostFocus() ? 'lost' : 'always', blockedBy: [] }),
		});
	}
}

@Component({
	imports: [BrnPopoverImports, ReturnsLostFocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover #popover="brnPopover" outsidePress="sloppy" [returnsLostFocus]="lost()" [finalFocus]="finalFocus()">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup"><input data-testid="field" /></div>
		</div>
		<p data-testid="text" style="position: fixed; top: 300px; left: 20px">Plain text of the page</p>
		<label data-testid="label" for="labelled" style="position: fixed; top: 500px; left: 20px">Label</label>
		<input id="labelled" data-testid="labelled" style="position: fixed; top: 530px; left: 20px" />
		<div brnPopover #second="brnPopover">
			<div brnPopoverPopup *brnPopoverPortal><input data-testid="second-field" /></div>
		</div>
		<p data-testid="opener" style="position: fixed; top: 560px; left: 20px" (click)="second.api.open()">Opener</p>
		<div brnPopover>
			<button brnPopoverTrigger data-testid="outer-trigger">Outer</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="outer" style="position: fixed; top: 100px; left: 200px">
				<div brnPopover outsidePress="sloppy">
					<button brnPopoverTrigger data-testid="inner-trigger">Inner</button>
					<div brnPopoverPopup *brnPopoverPortal data-testid="inner"><input data-testid="inner-field" /></div>
				</div>
			</div>
		</div>
		<button data-testid="other" style="position: fixed; top: 350px; left: 20px">Other</button>
		<button data-testid="chosen" style="position: fixed; top: 400px; left: 20px">Chosen</button>
		<button data-testid="again" style="position: fixed; top: 450px; left: 20px" (click)="popover.api.open()">
			Again
		</button>
	`,
})
class PressHost {
	public readonly lost = signal(false);
	public readonly finalFocus = signal<BrnFinalFocus>(true);
}

type TouchType = 'touchStart' | 'touchMove' | 'touchEnd';

async function touch(type: TouchType, element: Element, moved = 0): Promise<void> {
	const frame = window.frameElement?.getBoundingClientRect() ?? new DOMRect();
	const scale = frame.width / window.innerWidth || 1;
	const box = element.getBoundingClientRect();
	const point = { x: frame.left + (box.left + 5 + moved) * scale, y: frame.top + (box.top + 5) * scale };
	await cdp().send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [point] });
}

type Press = 'left' | 'right' | 'tap' | 'touch that moves a little';

async function pressOn(element: Element, press: Press): Promise<void> {
	switch (press) {
		case 'left':
		case 'right': {
			await userEvent.click(element, { button: press });
			return;
		}
		case 'tap': {
			await touch('touchStart', element);
			await touch('touchEnd', element);
			return;
		}
		case 'touch that moves a little': {
			await touch('touchStart', element);
			await touch('touchMove', element, 7);
			await touch('touchEnd', element);
			return;
		}
	}
}

const focused = () => (document.activeElement as HTMLElement).dataset['testid'] ?? document.activeElement?.nodeName;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe.each(brnChangeDetectionModes)('focus after a press that closes the popover (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<PressHost>;

	async function open(prepare: (host: PressHost) => void = () => undefined): Promise<void> {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(PressHost);
		prepare(fixture.componentInstance);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => find('popup') !== null && focused() === 'field');
	}

	async function closed(): Promise<void> {
		await until(fixture, () => find('popup') === null);
		await pause(300);
	}

	afterEach(() => {
		vi.restoreAllMocks();
		if (!fixture.componentRef.hostView.destroyed) fixture.destroy();
	});

	it.each(['left', 'right', 'tap', 'touch that moves a little'] as const)(
		'returns to the trigger after a real press on plain text: %s',
		async (press) => {
			await open();
			await pressOn(get('text'), press);
			await closed();
			expect(focused()).toBe('trigger');
		},
	);

	it('stays on another button that was pressed', async () => {
		await open();
		await pressOn(get('other'), 'left');
		await closed();
		expect(focused()).toBe('other');
	});

	it('returns while the mouse button is still down', async () => {
		await open();
		const released = vi.fn();
		window.addEventListener('pointerup', released, { capture: true, once: true });
		const seen = new Promise<string | undefined>((resolve) => {
			get('trigger').addEventListener('focus', () => resolve(released.mock.calls.length === 0 ? 'down' : 'up'), {
				once: true,
			});
		});
		await userEvent.click(get('text'), { delay: 200 });
		expect(await seen).toBe('down');
		window.removeEventListener('pointerup', released, { capture: true });
	});

	it.each([
		{ name: 'short', delay: 0 },
		{ name: 'long', delay: 200 },
	])('leaves the focus on the field whose label was pressed, $name press', async ({ delay }) => {
		await open();
		await userEvent.click(get('label'), { delay });
		await closed();
		expect(focused()).toBe('labelled');
	});

	it('leaves the focus in another popup that the same press opened', async () => {
		await open();
		await pressOn(get('opener'), 'left');
		await closed();
		expect(focused()).toBe('second-field');
	});

	it('returns to the outer trigger when one press closes a popover and the one around it', async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(PressHost);
		await settle(fixture);
		await userEvent.click(get('outer-trigger'));
		await until(fixture, () => find('outer') !== null);
		await userEvent.click(get('inner-trigger'));
		await until(fixture, () => focused() === 'inner-field');
		await userEvent.click(get('text'), { delay: 100 });
		await until(fixture, () => find('inner') === null && find('outer') === null);
		await pause(300);
		expect(focused()).toBe('outer-trigger');
	});

	it('with the rule `lost`, returns to the trigger when the press took the focus away', async () => {
		await open((host) => host.lost.set(true));
		await pressOn(get('text'), 'left');
		await closed();
		expect(focused()).toBe('trigger');
	});

	it('with the rule `lost`, leaves a focus that moved elsewhere after the press', async () => {
		await open((host) => host.lost.set(true));
		get('text').addEventListener('mousedown', (event) => {
			event.preventDefault();
			get('other').focus();
		});
		await pressOn(get('text'), 'left');
		await closed();
		expect(focused()).toBe('other');
	});

	it.each([
		{ name: 'an element', value: () => get('chosen') },
		{ name: 'a function', value: () => () => get('chosen') },
	])('goes to the custom `finalFocus`, $name', async ({ value }) => {
		await open((host) => host.finalFocus.set(true));
		fixture.componentInstance.finalFocus.set(value());
		await settle(fixture);
		await pressOn(get('text'), 'left');
		await closed();
		expect(focused()).toBe('chosen');
	});

	function holdFrames(): () => void {
		const held: FrameRequestCallback[] = [];
		const first = 1_000_000;
		vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => first + held.push(callback) - 1);
		vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
			if (id >= first) held.splice(id - first, 1, () => undefined);
		});
		return () => {
			vi.restoreAllMocks();
			for (const callback of held) callback(performance.now());
		};
	}

	const press = () => {
		get('text').dispatchEvent(
			new PointerEvent('pointerdown', { bubbles: true, composed: true, pointerType: 'mouse', isPrimary: true }),
		);
	};

	it('leaves the focus in a popup that opens again before the frame', async () => {
		await open();
		const runFrames = holdFrames();
		press();
		expect(fixture.debugElement.children[0]?.injector.get(BrnPopover).isOpen()).toBe(false);
		get('again').click();
		await until(fixture, () => find('popup') !== null && focused() === 'field');
		const trigger = vi.fn();
		get('trigger').addEventListener('focus', trigger);
		runFrames();
		await pause(100);
		expect(trigger).not.toHaveBeenCalled();
		expect(focused()).toBe('field');
	});

	it('moves no focus when the popover is destroyed before the frame', async () => {
		const outside = document.body.appendChild(document.createElement('button'));
		const focus = vi.fn();
		outside.addEventListener('focus', focus);
		await open();
		fixture.componentInstance.finalFocus.set(outside);
		await settle(fixture);
		const runFrames = holdFrames();
		press();
		fixture.destroy();
		runFrames();
		await pause(100);
		outside.remove();
		expect(focus).not.toHaveBeenCalled();
	});
});
