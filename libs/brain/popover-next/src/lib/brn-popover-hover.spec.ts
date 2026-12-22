import { ChangeDetectionStrategy, Component, Injector, type NgZone } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { brnMs } from '@spartan-ng/brain/core';
import { BrnPopoverImports } from '../index';
import { createBrnPopoverHandle } from './brn-popover-handle';
import { BrnHoverGlue } from './brn-popover-hover';
import { BrnPopoverRegistry } from './brn-popover-registry';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import { type BrnPopoverEvent, type BrnTriggerId, toBrnTriggerId } from './model/brn-popover-model';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover style="display: block; padding: 40px 0 0 150px">
			<button brnPopoverTrigger openOnHover [delay]="50" [closeDelay]="0" data-testid="trigger">Profile</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="content" style="width: 120px; height: 60px">
				<button data-testid="inside">Follow</button>
			</div>
		</div>
		<button data-testid="away" style="position: fixed; right: 0; bottom: 0">Away</button>
	`,
})
class HoverHost {}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const isOpen = () => document.querySelector('[data-testid="content"]') !== null;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function pointer(type: string, target: Element, init: PointerEventInit = {}): void {
	target.dispatchEvent(new PointerEvent(type, { bubbles: type === 'pointermove', pointerType: 'mouse', ...init }));
}

function centre(element: Element): { clientX: number; clientY: number } {
	const box = element.getBoundingClientRect();
	return { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
}

describe.each(brnChangeDetectionModes)('BrnPopover hover (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function hoverOpen(): Promise<ComponentFixture<HoverHost>> {
		const fixture = TestBed.createComponent(HoverHost);
		await settle(fixture);
		get('away').focus();
		pointer('pointerenter', get('trigger'));
		expect(isOpen()).toBe(false);
		await wait(80);
		await settle(fixture);
		expect(isOpen()).toBe(true);
		return fixture;
	}

	it('opens after the delay without moving focus', async () => {
		await hoverOpen();
		expect(document.activeElement).toBe(get('away'));
	});

	it('closes when the pointer leaves to somewhere else', async () => {
		const fixture = await hoverOpen();
		pointer('pointerleave', get('trigger'), { relatedTarget: get('away') });
		pointer('pointermove', get('away'), centre(get('away')));
		await wait(20);
		await settle(fixture);
		expect(isOpen()).toBe(false);
	});

	it('stays open while the pointer crosses the gap into the popup, and closes when it leaves the popup', async () => {
		const fixture = await hoverOpen();
		const trigger = get('trigger').getBoundingClientRect();
		const popup = get('content').getBoundingClientRect();
		const exit = { clientX: trigger.left + 5, clientY: trigger.bottom };
		pointer('pointerleave', get('trigger'), { relatedTarget: document.body, ...exit });
		pointer('pointermove', document.body, { clientX: trigger.left + 5, clientY: (trigger.bottom + popup.top) / 2 });
		await wait(20);
		await settle(fixture);
		expect(isOpen()).toBe(true);
		pointer('pointerenter', get('content'));
		pointer('pointerleave', get('content'), { relatedTarget: get('away') });
		await wait(20);
		await settle(fixture);
		expect(isOpen()).toBe(false);
	});

	it('does not open when the pointer leaves before the delay', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		pointer('pointerleave', get('trigger'), { relatedTarget: get('away') });
		await wait(80);
		await settle(fixture);
		expect(isOpen()).toBe(false);
	});

	it('stays open after a press on the hovered trigger, even when the pointer leaves', async () => {
		const fixture = await hoverOpen();
		get('trigger').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		get('trigger').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await settle(fixture);
		pointer('pointerleave', get('trigger'), { relatedTarget: get('away') });
		pointer('pointermove', get('away'), centre(get('away')));
		await wait(20);
		await settle(fixture);
		expect(isOpen()).toBe(true);
	});

	it('removes the pointer listener when a press makes a crossing popup click-sticky [root-13]', async () => {
		const fixture = await hoverOpen();
		const added = vi.spyOn(document, 'addEventListener');
		const removed = vi.spyOn(document, 'removeEventListener');
		try {
			pointer('pointerleave', get('trigger'), { relatedTarget: document.body });
			const listener = added.mock.calls.find(([type]) => type === 'pointermove')?.[1];
			expect(listener).toEqual(expect.any(Function));
			get('trigger').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
			await settle(fixture);
			expect(removed).toHaveBeenCalledWith('pointermove', listener);
			pointer('pointerleave', get('content'), { relatedTarget: get('away') });
			await wait(20);
			await settle(fixture);
			expect(isOpen()).toBe(true);
		} finally {
			added.mockRestore();
			removed.mockRestore();
		}
	});
});

describe('BrnHoverGlue focus leaves', () => {
	const T1 = toBrnTriggerId('t1');
	const T2 = toBrnTriggerId('t2');
	let first: HTMLButtonElement;
	let second: HTMLButtonElement;
	let child: HTMLSpanElement;
	let content: HTMLDivElement;
	let away: HTMLButtonElement;
	let registry: BrnPopoverRegistry;
	let sent: BrnPopoverEvent[];
	let glue: BrnHoverGlue;

	const button = (): HTMLButtonElement => document.body.appendChild(document.createElement('button'));
	const entry = (element: HTMLElement) => ({
		element,
		disabled: () => false,
		payload: () => undefined,
		closeDelay: () => 0,
		press: () => 'toggles' as const,
		ownerRenamed: () => undefined,
		registeredAs: () => null,
	});
	const zone = { run: <T>(fn: () => T) => fn(), runOutsideAngular: <T>(fn: () => T) => fn() } as unknown as NgZone;
	const blur = (relatedTarget: EventTarget | null) => new FocusEvent('blur', { relatedTarget });

	beforeEach(() => {
		first = button();
		second = button();
		child = second.appendChild(document.createElement('span'));
		content = document.body.appendChild(document.createElement('div'));
		away = button();
		const handle = createBrnPopoverHandle();
		handle.registerTrigger(T1, entry(first));
		handle.registerTrigger(T2, entry(second));
		registry = new BrnPopoverRegistry(
			() => handle,
			() => undefined,
			TestBed.inject(Injector),
			() => false,
		);
		sent = [];
		glue = new BrnHoverGlue({
			document,
			zone,
			content: () => content,
			triggerElement: () => first,
			activeTrigger: (): BrnTriggerId | null => T1,
			closeDelayOf: () => brnMs(0),
			triggerAt: (node) => registry.triggerAt(node),
			send: (event) => sent.push(event),
		});
	});

	afterEach(() => {
		for (const element of [first, second, content, away]) element.remove();
	});

	it('finds the registered trigger that holds a node, the innermost first', () => {
		expect(registry.triggerAt(second)).toBe(T2);
		expect(registry.triggerAt(child)).toBe(T2);
		expect(registry.triggerAt(away)).toBeNull();
		expect(registry.triggerAt(null)).toBeNull();
	});

	it('reports a sibling trigger, or a child of one, as where focus went from a trigger', () => {
		glue.triggerBlurred(T1, 'none', second);
		glue.triggerBlurred(T1, 'none', child);
		glue.triggerBlurred(T1, 'none', away);
		expect(sent).toEqual([
			{
				type: 'hover-leave',
				closeDelay: 0,
				from: { kind: 'trigger', trigger: T1 },
				via: 'focus',
				to: { kind: 'trigger', trigger: T2 },
			},
			{
				type: 'hover-leave',
				closeDelay: 0,
				from: { kind: 'trigger', trigger: T1 },
				via: 'focus',
				to: { kind: 'trigger', trigger: T2 },
			},
			{
				type: 'hover-leave',
				closeDelay: 0,
				from: { kind: 'trigger', trigger: T1 },
				via: 'focus',
				to: { kind: 'elsewhere' },
			},
		]);
	});

	it('keeps tracking the pointer until the model says stop, whatever the pointer reaches [root-13]', () => {
		const removed = vi.spyOn(document, 'removeEventListener');
		try {
			glue.exit({
				type: 'track-hover-exit',
				closeDelay: brnMs(0),
				from: { kind: 'trigger', trigger: T1 },
				exit: { x: 0, y: 0 },
			});
			glue.triggerEntered(T1, 0, 'hover', false);
			glue.popupEntered();
			content.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
			expect(removed).not.toHaveBeenCalledWith('pointermove', expect.any(Function));
			glue.exit({ type: 'stop-hover-exit-tracking' });
			expect(removed).toHaveBeenCalledWith('pointermove', expect.any(Function));
		} finally {
			removed.mockRestore();
		}
	});

	describe('with an overlay opened from within the popup', () => {
		const TRIGGER = { kind: 'trigger', trigger: T1 } as const;
		const POPUP = { kind: 'popup' } as const;
		const move = (target: EventTarget) =>
			target.dispatchEvent(
				new PointerEvent('pointermove', {
					bubbles: true,
					composed: true,
					pointerType: 'mouse',
					clientX: 7,
					clientY: 9,
				}),
			);
		const left = (relatedTarget: EventTarget) => new PointerEvent('pointerleave', { relatedTarget });
		const withShadow = (host: HTMLElement) => {
			const inner = document.createElement('span');
			host.attachShadow({ mode: 'open' }).append(inner);
			return inner;
		};
		let nested: HTMLElement;

		beforeEach(() => {
			nested = document.body.appendChild(document.createElement('div'));
			glue = new BrnHoverGlue({
				document,
				zone,
				content: () => content,
				triggerElement: () => first,
				activeTrigger: (): BrnTriggerId | null => T1,
				closeDelayOf: () => brnMs(0),
				triggerAt: (node) => registry.triggerAt(node),
				send: (event) => sent.push(event),
				holds: (node) => nested.contains(node),
			});
		});

		afterEach(() => {
			glue.stop();
			nested.remove();
		});

		it('reports that the pointer reached it, and from where', () => {
			glue.triggerLeft(T1, first, left(nested));
			glue.popupLeft(first, left(nested));
			expect(sent).toEqual([
				{ type: 'hover-nested', from: TRIGGER },
				{ type: 'hover-nested', from: POPUP },
			]);
		});

		it('reports that the pointer reached it on its way to the popup', () => {
			glue.exit({ type: 'track-hover-exit', closeDelay: brnMs(0), from: TRIGGER, exit: { x: 0, y: 0 } });
			sent.length = 0;
			move(nested);
			expect(sent).toEqual([{ type: 'hover-nested', from: TRIGGER }]);
		});

		it('reports a leave of the popup when the pointer that came from there is on neither of them', () => {
			glue.exit({ type: 'track-nested-exit', from: POPUP });
			move(nested);
			move(content);
			expect(sent).toEqual([]);
			move(away);
			expect(sent).toEqual([{ type: 'hover-leave', closeDelay: 0, from: POPUP, via: 'hover' }]);
		});

		it('reports only the return to it while it waits for the pointer to come back', () => {
			glue.exit({ type: 'track-nested-return' });
			move(away);
			move(content);
			document.documentElement.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
			expect(sent).toEqual([]);
			move(nested);
			expect(sent).toEqual([{ type: 'hover-nested', from: { kind: 'page' } }]);
			glue.exit({ type: 'stop-nested-return' });
			move(nested);
			expect(sent).toHaveLength(1);
		});

		it('reports a leave of the popup when the pointer that came back from the page leaves again', () => {
			glue.exit({ type: 'track-nested-exit', from: { kind: 'page' } });
			move(away);
			expect(sent).toEqual([{ type: 'hover-leave', closeDelay: 0, from: POPUP, via: 'hover' }]);
		});

		it('goes on with the way to the popup when the pointer that came from the trigger is on neither of them', () => {
			glue.exit({ type: 'track-nested-exit', from: TRIGGER });
			move(away);
			expect(sent).toEqual([{ type: 'hover-cross', closeDelay: 0, from: TRIGGER, exit: { x: 7, y: 9 } }]);
		});

		it('finds the pointer on it when it lies inside a shadow root', () => {
			const host = document.body.appendChild(document.createElement('div'));
			host.attachShadow({ mode: 'open' }).append(nested);
			glue.exit({ type: 'track-nested-exit', from: POPUP });
			move(nested);
			expect(sent).toEqual([]);
			host.remove();
		});

		it('finds the pointer on it, and on the popup, over an element with a shadow root of its own', () => {
			const inNested = withShadow(nested.appendChild(document.createElement('div')));
			const inContent = withShadow(content.appendChild(document.createElement('div')));
			glue.exit({ type: 'track-nested-exit', from: POPUP });
			move(inNested);
			move(inContent);
			expect(sent).toEqual([]);
		});
	});

	describe('the pointer it follows on its way out', () => {
		const leavesWindow = (pointerType: string) =>
			document.documentElement.dispatchEvent(new PointerEvent('pointerleave', { pointerType }));
		const LEAVE = { type: 'hover-leave', closeDelay: 0, from: { kind: 'popup' }, via: 'hover' };

		beforeEach(() => {
			glue.exit({ type: 'track-nested-exit', from: { kind: 'popup' } });
		});

		afterEach(() => {
			glue.stop();
		});

		it('is not a finger, which leaves the page whenever it is lifted', () => {
			away.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch' }));
			leavesWindow('touch');
			expect(sent).toEqual([]);
		});

		it.each(['mouse', 'pen'])('is a %s', (pointerType) => {
			leavesWindow(pointerType);
			expect(sent).toEqual([LEAVE]);
		});
	});

	it('reports a sibling trigger as where focus went from the popup', () => {
		glue.popupBlurred(first, blur(child));
		glue.popupBlurred(first, blur(away));
		expect(sent).toEqual([
			{
				type: 'hover-leave',
				closeDelay: 0,
				from: { kind: 'popup' },
				via: 'focus',
				to: { kind: 'trigger', trigger: T2 },
			},
			{ type: 'hover-leave', closeDelay: 0, from: { kind: 'popup' }, via: 'focus', to: { kind: 'elsewhere' } },
		]);
	});
});
