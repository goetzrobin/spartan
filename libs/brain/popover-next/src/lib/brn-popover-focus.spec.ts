import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnPopover [modal]="modal()" (openChangeDetails)="onDetails($event)">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">
				<input data-testid="first" />
				<div brnPopover>
					<button brnPopoverTrigger data-testid="child-trigger">More</button>
					<div brnPopoverContent *brnPopoverPortal data-testid="child-content">
						<button data-testid="child-button">Inner</button>
					</div>
				</div>
				@if (closePart()) {
					<button brnPopoverClose data-testid="close">Close</button>
				}
				<button data-testid="last">Last</button>
			</div>
		</div>
		<button data-testid="after">After</button>
		<div [style.height.px]="spacer()"></div>
	`,
})
class FocusHost {
	public readonly modal = signal<boolean | 'trap-focus'>(false);
	public readonly closePart = signal(false);
	public readonly spacer = signal(0);
	public readonly reasons: string[] = [];

	onDetails(details: BrnPopoverChangeDetails): void {
		this.reasons.push(`${details.open ? 'open' : 'close'}:${details.reason}`);
	}
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const focused = () => document.activeElement?.getAttribute('data-testid') ?? '';
const isOpen = () => document.querySelector('[data-testid="content"]') !== null;

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string, pointerType = 'mouse'): Promise<void> {
	const element = get(id);
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

async function tab(fixture: ComponentFixture<unknown>, shiftKey = false): Promise<void> {
	document.activeElement?.dispatchEvent(
		new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }),
	);
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover focus (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function open(setup: (host: FocusHost) => void = () => undefined): Promise<ComponentFixture<FocusHost>> {
		const fixture = TestBed.createComponent(FocusHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		await press(fixture, 'trigger');
		expect(isOpen()).toBe(true);
		return fixture;
	}

	afterEach(() => {
		window.scrollTo(0, 0);
	});

	it('Tab from the trigger moves into the popup, and Shift+Tab from its first field goes back [root-30, root-33, root-36]', async () => {
		const fixture = await open();
		get('trigger').focus();
		await tab(fixture);
		expect(focused()).toBe('first');
		await tab(fixture, true);
		expect(focused()).toBe('trigger');
		expect(isOpen()).toBe(true);
	});

	it('Tab past the last element closes the popup and moves to the element after the trigger [root-27, root-32, root-35, root-61]', async () => {
		const fixture = await open();
		get('last').focus();
		await tab(fixture);
		expect(isOpen()).toBe(false);
		expect(focused()).toBe('after');
		expect(fixture.componentInstance.reasons).toEqual(['open:trigger-press', 'close:focus-out']);
	});

	it('Shift+Tab back to the trigger, then again, closes and moves before it [root-31, root-34]', async () => {
		const fixture = await open();
		get('first').focus();
		await tab(fixture, true);
		expect(focused()).toBe('trigger');
		await tab(fixture, true);
		expect(isOpen()).toBe(false);
		expect(focused()).toBe('before');
	});

	it('keeps Tab inside a modal popup with a Close part, in both directions [root-60]', async () => {
		const fixture = await open((host) => {
			host.modal.set(true);
			host.closePart.set(true);
		});
		get('last').focus();
		await tab(fixture);
		expect(focused()).toBe('first');
		await tab(fixture, true);
		expect(focused()).toBe('last');
		expect(isOpen()).toBe(true);
	});

	it('keeps Tab inside with trap-focus', async () => {
		const fixture = await open((host) => host.modal.set('trap-focus'));
		get('last').focus();
		await tab(fixture);
		expect(focused()).toBe('first');
	});

	it('closes when focus moves elsewhere without a key or a press, but not into a nested popup', async () => {
		const fixture = await open();
		await press(fixture, 'child-trigger');
		get('child-button').focus();
		await settle(fixture);
		expect(isOpen()).toBe(true);
		get('after').focus();
		await settle(fixture);
		expect(isOpen()).toBe(false);
		expect(fixture.componentInstance.reasons.at(-1)).toBe('close:focus-out');
	});

	it('closes as soon as focus leaves the popup on a pointer down outside [root-41]', async () => {
		const fixture = await open();
		get('first').focus();
		get('after').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		get('after').focus();
		await settle(fixture);
		expect(isOpen()).toBe(false);
		expect(fixture.componentInstance.reasons.at(-1)).toBe('close:focus-out');
		expect(focused()).toBe('after');
	});

	it('stays open when a pointer down moves focus to its own trigger or into a nested popup [root-41]', async () => {
		const fixture = await open();
		await press(fixture, 'child-trigger');
		get('child-button').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		get('child-button').focus();
		await settle(fixture);
		expect(isOpen()).toBe(true);
		get('trigger').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		get('trigger').focus();
		await settle(fixture);
		expect(isOpen()).toBe(true);
	});

	it('does not scroll a long page when it moves focus into the popup', async () => {
		await open((host) => host.spacer.set(3000));
		expect(focused()).toBe('first');
		expect(window.scrollY).toBe(0);
	});

	it('focuses the popup itself after a touch press, so no on-screen keyboard opens', async () => {
		const fixture = TestBed.createComponent(FocusHost);
		await settle(fixture);
		await press(fixture, 'trigger', 'touch');
		expect(focused()).toBe('content');
	});
});
