import { ChangeDetectionStrategy, Component, Directive, inject, input, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { brnMs } from '@spartan-ng/brain/core';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports, provideBrnPopoverParent } from '../index';
import { BrnPopover } from './brn-popover';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import { BRN_NO_BUBBLES } from './model/brn-popover-context';
import { toBrnTriggerId } from './model/brn-popover-model';
import type { BrnPopoverBubbles } from './model/brn-popover-step-model';

@Directive({ selector: '[brnTestNestedPopover]', providers: [provideBrnPopoverParent()] })
class NestedPopover {
	public readonly bubbles = input<BrnPopoverBubbles>(BRN_NO_BUBBLES);

	constructor() {
		inject(BrnPopover).behavior.use({ bubbles: () => this.bubbles() });
	}
}

@Component({
	imports: [BrnPopoverImports, NestedPopover],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before-outer">Before</button>
		<div brnPopover #outer="brnPopover" (openChangeDetails)="outerChanges.push($event)">
			<button brnPopoverTrigger data-testid="outer-trigger">Outer</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="outer-popup">
				<div
					brnPopover
					brnTestNestedPopover
					#inner="brnPopover"
					[bubbles]="bubbles()"
					(openChangeDetails)="innerChanges.push($event)"
				>
					<button brnPopoverTrigger id="inner-trigger" openOnHover [delay]="0" data-testid="inner-trigger">
						Inner
					</button>
					<div brnPopoverPopup *brnPopoverPortal data-testid="inner-popup">
						<button
							data-testid="inner-item"
							(click)="inner.send({ type: 'item-press' }, $event)"
							(keydown)="tab($event, inner)"
						>
							Item
						</button>
					</div>
				</div>
				<button data-testid="after-inner">After inner</button>
			</div>
		</div>
		<button data-testid="after-outer">After</button>
	`,
})
class NestedHost {
	public readonly bubbles = signal<BrnPopoverBubbles>(BRN_NO_BUBBLES);
	public readonly outerChanges: BrnPopoverChangeDetails[] = [];
	public readonly innerChanges: BrnPopoverChangeDetails[] = [];

	tab(event: KeyboardEvent, popover: BrnPopover): void {
		if (event.key !== 'Tab') return;
		event.preventDefault();
		event.stopPropagation();
		popover.send({ type: 'popup-tab', backward: event.shiftKey }, event);
	}
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

function expanded(id: string): string | null {
	return get(id).getAttribute('aria-expanded');
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const INNER = toBrnTriggerId('inner-trigger');

describe.each(brnChangeDetectionModes)('nested BrnPopovers (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	interface Opened {
		readonly fixture: ComponentFixture<NestedHost>;
		readonly child: BrnPopover;
	}

	async function bothOpen(bubbles: Partial<BrnPopoverBubbles> = {}): Promise<Opened> {
		const fixture = TestBed.createComponent(NestedHost);
		fixture.componentInstance.bubbles.set({ ...BRN_NO_BUBBLES, ...bubbles });
		await settle(fixture);
		get('outer-trigger').click();
		await settle(fixture);
		get('inner-trigger').click();
		await settle(fixture);
		expect(expanded('outer-trigger')).toBe('true');
		expect(expanded('inner-trigger')).toBe('true');
		return { fixture, child: inner(fixture) };
	}

	function popoverOf(fixture: ComponentFixture<NestedHost>, trigger: string): BrnPopover {
		const host = get(trigger).parentElement;
		return fixture.debugElement.query((node) => node.nativeElement === host).injector.get(BrnPopover);
	}

	function inner(fixture: ComponentFixture<NestedHost>): BrnPopover {
		return popoverOf(fixture, 'inner-trigger');
	}

	function reasons(changes: readonly BrnPopoverChangeDetails[]): string[] {
		return changes.filter((change) => !change.open).map((change) => change.reason);
	}

	it('closes the child when the parent closes', async () => {
		const { fixture, child } = await bothOpen();
		popoverOf(fixture, 'outer-trigger').api.close();
		await settle(fixture);
		expect(expanded('outer-trigger')).toBe('false');
		expect(child.isOpen()).toBe(false);
		expect(reasons(fixture.componentInstance.innerChanges)).toEqual(['none']);
	});

	it('closes the whole tree with reason item-press when the child bubbles item presses', async () => {
		const { fixture, child } = await bothOpen({ itemPress: true });
		get('inner-item').click();
		await settle(fixture);
		expect(expanded('outer-trigger')).toBe('false');
		expect(child.isOpen()).toBe(false);
		expect(reasons(fixture.componentInstance.innerChanges)).toEqual(['item-press']);
		expect(reasons(fixture.componentInstance.outerChanges)).toEqual(['item-press']);
		expect(document.activeElement).toBe(get('outer-trigger'));
	});

	it('closes only the child on an item press that does not bubble', async () => {
		const { fixture } = await bothOpen();
		get('inner-item').click();
		await settle(fixture);
		expect(expanded('inner-trigger')).toBe('false');
		expect(expanded('outer-trigger')).toBe('true');
		expect(reasons(fixture.componentInstance.outerChanges)).toEqual([]);
	});

	it('closes the parent too on Escape in the child when the child bubbles Escape', async () => {
		const { fixture, child } = await bothOpen({ escapeKey: true });
		get('inner-item').focus();
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(expanded('outer-trigger')).toBe('false');
		expect(child.isOpen()).toBe(false);
		expect(reasons(fixture.componentInstance.innerChanges)).toEqual(['escape-key']);
		expect(reasons(fixture.componentInstance.outerChanges)).toEqual(['escape-key']);
		expect(document.activeElement).toBe(get('outer-trigger'));
	});

	it('closes only the child on Escape when the child does not bubble it', async () => {
		const { fixture } = await bothOpen();
		get('inner-item').focus();
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(expanded('inner-trigger')).toBe('false');
		expect(expanded('outer-trigger')).toBe('true');
		expect(document.activeElement).toBe(get('inner-trigger'));
	});

	it.each([
		{ shift: false, destination: 'after-inner' },
		{ shift: true, destination: 'inner-trigger' },
	])(
		'Tab with shift $shift from a child that does not bubble it closes the child and focuses $destination',
		async ({ shift, destination }) => {
			const { fixture } = await bothOpen();
			get('inner-item').focus();
			await userEvent.keyboard(shift ? '{Shift>}{Tab}{/Shift}' : '{Tab}');
			await settle(fixture);
			expect(expanded('inner-trigger')).toBe('false');
			expect(expanded('outer-trigger')).toBe('true');
			expect(reasons(fixture.componentInstance.innerChanges)).toEqual(['focus-out']);
			expect(document.activeElement).toBe(get(destination));
		},
	);

	it.each([{ shift: false, destination: 'after-outer' }])(
		'Tab with shift $shift from a child that bubbles it closes the tree and focuses $destination',
		async ({ shift, destination }) => {
			const { fixture, child } = await bothOpen({ popupTab: true });
			get('inner-item').focus();
			await userEvent.keyboard(shift ? '{Shift>}{Tab}{/Shift}' : '{Tab}');
			await settle(fixture);
			expect(expanded('outer-trigger')).toBe('false');
			expect(child.isOpen()).toBe(false);
			expect(reasons(fixture.componentInstance.outerChanges)).toEqual(['focus-out']);
			expect(reasons(fixture.componentInstance.innerChanges)).toEqual(['none']);
			expect(document.activeElement).toBe(get(destination));
		},
	);

	it('Shift+Tab from a child that bubbles Tab closes only the child and focuses its trigger', async () => {
		const { fixture, child } = await bothOpen({ popupTab: true });
		get('inner-item').focus();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await settle(fixture);
		expect(child.isOpen()).toBe(false);
		expect(expanded('outer-trigger')).toBe('true');
		expect(reasons(fixture.componentInstance.innerChanges)).toEqual(['focus-out']);
		expect(reasons(fixture.componentInstance.outerChanges)).toEqual([]);
		expect(document.activeElement).toBe(get('inner-trigger'));
	});

	it('closes a hover-opened child after the close delay when its trigger loses the highlight', async () => {
		const fixture = TestBed.createComponent(NestedHost);
		await settle(fixture);
		get('outer-trigger').click();
		await settle(fixture);
		get('inner-trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await wait(20);
		await settle(fixture);
		expect(expanded('inner-trigger')).toBe('true');
		inner(fixture).send({
			type: 'trigger-unhighlighted',
			trigger: INNER,
			timing: { kind: 'after-delay', closeDelay: brnMs(150) },
			cause: 'moved-away',
		});
		await wait(30);
		await settle(fixture);
		expect(expanded('inner-trigger')).toBe('true');
		await wait(250);
		await settle(fixture);
		expect(expanded('inner-trigger')).toBe('false');
		expect(expanded('outer-trigger')).toBe('true');
	});

	it('closes a hover-opened child at once when the parent closes', async () => {
		const fixture = TestBed.createComponent(NestedHost);
		await settle(fixture);
		get('outer-trigger').click();
		await settle(fixture);
		get('inner-trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await wait(20);
		await settle(fixture);
		const child = inner(fixture);
		expect(child.isOpen()).toBe(true);
		popoverOf(fixture, 'outer-trigger').api.close();
		expect(child.isOpen()).toBe(false);
		await settle(fixture);
		expect(reasons(fixture.componentInstance.innerChanges)).toEqual(['trigger-hover']);
	});

	it('closes a pinned child at once when its trigger loses the highlight', async () => {
		const { fixture, child } = await bothOpen();
		child.send({
			type: 'trigger-unhighlighted',
			trigger: INNER,
			timing: { kind: 'after-delay', closeDelay: brnMs(150) },
			cause: 'moved-away',
		});
		await settle(fixture);
		expect(expanded('inner-trigger')).toBe('false');
		expect(expanded('outer-trigger')).toBe('true');
		expect(reasons(fixture.componentInstance.innerChanges)).toEqual(['none']);
	});

	it('keeps the child open when another trigger loses the highlight', async () => {
		const { fixture, child } = await bothOpen();
		child.send({
			type: 'trigger-unhighlighted',
			trigger: toBrnTriggerId('other'),
			timing: { kind: 'after-delay', closeDelay: brnMs(0) },
			cause: 'moved-away',
		});
		await settle(fixture);
		expect(expanded('inner-trigger')).toBe('true');
	});
});
