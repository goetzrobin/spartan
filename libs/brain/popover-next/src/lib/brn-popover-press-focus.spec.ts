import { ChangeDetectionStrategy, Component, Directive, inject, input, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
import { type BrnFinalFocus, BrnPopover, BrnPopoverImports } from '../index';
import { find, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import { toBrnTriggerId } from './model/brn-popover-model';

@Directive({ selector: '[brnReturnsLostFocus]' })
class ReturnsLostFocus {
	public readonly brnReturnsLostFocus = input.required<boolean>();

	constructor() {
		inject(BrnPopover).behavior.add({
			finalFocus: () => ({ kind: 'trigger', when: this.brnReturnsLostFocus() ? 'lost' : 'always', blockedBy: [] }),
		});
	}
}

@Component({
	imports: [BrnPopoverImports, ReturnsLostFocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnPopover
			#popover="brnPopover"
			outsidePress="sloppy"
			[brnReturnsLostFocus]="lost()"
			[finalFocus]="finalFocus()"
		>
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<input data-testid="field" />
			</div>
		</div>
		<p data-testid="text" style="position: fixed; top: 300px; left: 20px">Plain text of the page</p>
		<label data-testid="label" for="labelled" style="position: fixed; top: 500px; left: 20px">Label</label>
		<input id="labelled" data-testid="labelled" style="position: fixed; top: 530px; left: 20px" />
		<div brnPopover #second="brnPopover">
			<div brnPopoverPopup *brnPopoverPortal [initialFocus]="secondFocus()"><input data-testid="second-field" /></div>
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
		<div brnPopover [open]="staying()" (openChange)="staying.set(staying() || $event)">
			<button brnPopoverTrigger data-testid="staying-trigger">Staying</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="staying" style="position: fixed; top: 100px; left: 200px">
				<div brnPopover #leaving="brnPopover" outsidePress="sloppy" (openChange)="offered.set($event)">
					@if (offered()) {
						<button brnPopoverTrigger data-testid="opener-trigger">Trigger</button>
						<button data-testid="opener-button" (click)="leaving.api.open()">Button</button>
					}
					<div brnPopoverPopup *brnPopoverPortal><input data-testid="leaving-field" /></div>
				</div>
			</div>
		</div>
		<div data-testid="container" tabindex="-1" style="position: fixed; top: 590px; left: 20px">
			<p data-testid="container-text">Text in a container</p>
		</div>
		<button data-testid="shows" style="position: fixed; top: 480px; left: 20px" (click)="shown.set(true)">Show</button>
		@if (shown()) {
			<div brnPopover outsidePress="sloppy" [defaultOpen]="true" (openChangeComplete)="shown.set($event)">
				<div brnPopoverPopup *brnPopoverPortal><input data-testid="removed-field" /></div>
			</div>
		}
		<div brnPopover #swapping="brnPopover" outsidePress="sloppy">
			@if (swapping.isOpen()) {
				<button brnPopoverTrigger id="swapped" data-testid="swapped">Hide</button>
			} @else {
				<button brnPopoverTrigger id="swapped" data-testid="swapped">Show</button>
			}
			<div brnPopoverPopup *brnPopoverPortal><input data-testid="swapping-field" /></div>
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
	public readonly shown = signal(false);
	public readonly offered = signal(true);
	public readonly staying = signal(false);
	public readonly finalFocus = signal<BrnFinalFocus>(true);
	public readonly secondFocus = signal<false | undefined>(undefined);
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

	function holdFramesOf(action: () => void): () => void {
		const held: FrameRequestCallback[] = [];
		const first = 1_000_000;
		vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => first + held.push(callback) - 1);
		vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
			if (id >= first) held.splice(id - first, 1, () => undefined);
		});
		action();
		vi.restoreAllMocks();
		return () => {
			for (const callback of held) callback(performance.now());
		};
	}

	it.each([
		{ name: 'an element', value: () => get('chosen') },
		{ name: 'a function', value: () => () => get('chosen') },
	])(
		'leaves the focus in another popup that opened before the frame, with a custom `finalFocus`: $name',
		async ({ value }) => {
			await open();
			fixture.componentInstance.finalFocus.set(value());
			await settle(fixture);
			const runFrames = holdFramesOf(press);
			get('opener').click();
			await until(fixture, () => focused() === 'second-field');
			runFrames();
			await pause(100);
			expect(focused()).toBe('second-field');
		},
	);

	it('goes to the custom `finalFocus` when the popup that opened before the frame takes no focus', async () => {
		await open((host) => host.secondFocus.set(false));
		fixture.componentInstance.finalFocus.set(get('chosen'));
		await settle(fixture);
		const runFrames = holdFramesOf(press);
		get('opener').click();
		await until(fixture, () => find('second-field') !== null);
		await pause(100);
		runFrames();
		expect(focused()).toBe('chosen');
	});

	it('returns to the trigger that the close put in place of the one that opened it', async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(PressHost);
		await settle(fixture);
		await userEvent.click(get('swapped'));
		await until(fixture, () => focused() === 'swapping-field');
		const whileOpen = get('swapped');
		await pressOn(get('text'), 'left');
		await until(fixture, () => find('swapping-field') === null);
		await pause(300);
		expect(get('swapped')).not.toBe(whileOpen);
		expect(focused()).toBe('swapped');
	});

	it.each([
		{ opener: 'opener-trigger', by: 'Escape' },
		{ opener: 'opener-trigger', by: 'press' },
		{ opener: 'opener-button', by: 'Escape' },
		{ opener: 'opener-button', by: 'press' },
	])('returns to the trigger of the popover around it when the close removes $opener: $by', async ({ opener, by }) => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(PressHost);
		await settle(fixture);
		await userEvent.click(get('staying-trigger'));
		await until(fixture, () => find('staying') !== null);
		await userEvent.click(get(opener));
		await until(fixture, () => focused() === 'leaving-field');
		if (by === 'Escape') await userEvent.keyboard('{Escape}');
		else await pressOn(get('text'), 'left');
		await until(fixture, () => find('leaving-field') === null);
		await pause(300);
		expect(find(opener)).toBeNull();
		expect(find('staying')).not.toBeNull();
		expect(focused()).toBe('staying-trigger');
	});

	it('still goes to the custom `finalFocus` when the page around the popover is gone before the frame', async () => {
		const outside = document.body.appendChild(document.createElement('button'));
		await open();
		fixture.componentInstance.finalFocus.set(outside);
		await settle(fixture);
		const runFrames = holdFrames();
		press();
		fixture.destroy();
		expect(document.activeElement).not.toBe(outside);
		runFrames();
		expect(document.activeElement).toBe(outside);
		outside.remove();
	});

	it('returns to what had it before, when the owner removes the popover as soon as it has closed', async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(PressHost);
		await settle(fixture);
		get('shows').focus();
		get('shows').click();
		await until(fixture, () => focused() === 'removed-field');
		await pressOn(get('text'), 'left');
		await until(fixture, () => find('removed-field') === null);
		await pause(300);
		expect(fixture.componentInstance.shown()).toBe(false);
		expect(focused()).toBe('shows');
	});

	it('goes to the custom `finalFocus` also when a label was pressed, as in Base UI', async () => {
		await open();
		fixture.componentInstance.finalFocus.set(get('chosen'));
		await settle(fixture);
		await pressOn(get('label'), 'left');
		await closed();
		expect(focused()).toBe('chosen');
	});

	it('stays on an element with `tabindex="-1"` whose text was pressed, as in Base UI', async () => {
		await open();
		await pressOn(get('container-text'), 'left');
		await closed();
		expect(focused()).toBe('container');
	});

	it('drops the waiting return when a hover opens the popover again, which takes no focus', async () => {
		await open();
		fixture.componentInstance.finalFocus.set(get('chosen'));
		await settle(fixture);
		const runFrames = holdFrames();
		press();
		const trigger = toBrnTriggerId(get('trigger').id);
		const popover = fixture.debugElement.children[0]?.injector.get(BrnPopover);
		popover?.send({ type: 'hover-enter', trigger, delay: 0, via: 'hover', warm: false });
		await until(fixture, () => popover?.isOpen() === true);
		runFrames();
		await pause(100);
		expect(focused()).not.toBe('chosen');
	});
});
