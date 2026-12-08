import { type AfterViewInit, ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<p id="blank">Text</p>
		@if (showPopover()) {
			<div
				brnPopover
				[keepMounted]="keepMounted()"
				(openChange)="changes.push($event)"
				(openChangeComplete)="completed.push($event)"
			>
				<button brnPopoverTrigger id="trigger">Open</button>
				<button brnPopoverClose id="close-outside">Close</button>
				@switch (template()) {
					@case ('first') {
						<div brnPopoverContent *brnPopoverPortal="let ctx" data-testid="first">
							<button id="first-button">First</button>
						</div>
					}
					@case ('second') {
						<div brnPopoverContent *brnPopoverPortal="let ctx" data-testid="second">Second</div>
					}
				}
			</div>
		}
	`,
})
class SwapHost {
	public readonly showPopover = signal(true);
	public readonly keepMounted = signal(false);
	public readonly template = signal<'first' | 'second' | 'none'>('first');
	public readonly changes: boolean[] = [];
	public readonly completed: boolean[] = [];
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [open]="open()" (openChangeComplete)="completed.push($event)">
			<button brnPopoverTrigger id="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal="let ctx" data-testid="first">First</div>
		</div>
	`,
})
class ClosedOnMountHost implements AfterViewInit {
	public readonly open = signal(true);
	public readonly completed: boolean[] = [];

	ngAfterViewInit(): void {
		this.open.set(false);
	}
}

const byId = (id: string) => document.getElementById(id);
const shown = (name: string) => document.querySelector<HTMLElement>(`[data-testid="${name}"]`);

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const target = byId(id);
	target?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true, pointerType: 'mouse' }));
	target?.focus();
	target?.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, detail: 1 }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover content templates (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function create(setup: (host: SwapHost) => void = () => undefined) {
		const fixture = TestBed.createComponent(SwapHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture;
	}

	it('a Close part outside the content renders while the popover is closed [close-2]', async () => {
		const fixture = await create();
		const close = byId('close-outside');
		expect(close).toBeInstanceOf(HTMLButtonElement);
		expect(close?.isConnected).toBe(true);
		await press(fixture, 'close-outside');
		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it('completes the open and the close at once without animations, and removes the popup [conformance-25, conformance-26, conformance-30, old-pop-9]', async () => {
		const fixture = await create();
		await press(fixture, 'trigger');
		expect(shown('first')).not.toBeNull();
		expect(fixture.componentInstance.completed).toEqual([true]);
		await press(fixture, 'trigger');
		expect(shown('first')).toBeNull();
		expect(fixture.componentInstance.completed).toEqual([true, false]);
	});

	it('a new content template set while closed is used on the next open [ngp-41]', async () => {
		const fixture = await create();
		await press(fixture, 'trigger');
		await press(fixture, 'trigger');
		fixture.componentInstance.template.set('second');
		await settle(fixture);
		await press(fixture, 'trigger');
		expect(shown('first')).toBeNull();
		expect(shown('second')?.textContent).toBe('Second');
	});

	it('content swapped while open: the new content shows, it stays open and takes focus [ngp-44]', async () => {
		const fixture = await create();
		await press(fixture, 'trigger');
		byId('first-button')?.focus();
		fixture.componentInstance.template.set('second');
		await settle(fixture);
		expect(shown('first')).toBeNull();
		expect(shown('second')?.textContent).toBe('Second');
		expect(fixture.componentInstance.changes).toEqual([true]);
		expect(byId('trigger')?.getAttribute('aria-expanded')).toBe('true');
		expect(shown('second')?.contains(document.activeElement)).toBe(true);
		await press(fixture, 'blank');
		expect(shown('second')).toBeNull();
		expect(fixture.componentInstance.changes).toEqual([true, false]);
	});

	it('a kept view is discarded when the template changes while hidden [ngp-32]', async () => {
		const fixture = await create((host) => host.keepMounted.set(true));
		await press(fixture, 'trigger');
		await press(fixture, 'trigger');
		expect(shown('first')?.parentElement?.hidden).toBe(true);
		fixture.componentInstance.template.set('second');
		await settle(fixture);
		expect(shown('first')).toBeNull();
		await press(fixture, 'trigger');
		expect(shown('second')?.parentElement?.hidden).toBe(false);
		expect(byId('trigger')?.getAttribute('aria-expanded')).toBe('true');
	});

	it('content cleared while it holds focus: it closes and focus returns to the trigger [ngp-18]', async () => {
		const fixture = await create();
		await press(fixture, 'trigger');
		byId('first-button')?.focus();
		fixture.componentInstance.template.set('none');
		await settle(fixture);
		expect(fixture.componentInstance.changes).toEqual([true, false]);
		expect(byId('trigger')?.getAttribute('aria-expanded')).toBe('false');
		expect(document.activeElement?.id).toBe('trigger');
	});

	it('removing the popover directive destroys the popover and its content, with no output [ngp-26]', async () => {
		const fixture = await create();
		await press(fixture, 'trigger');
		expect(shown('first')).not.toBeNull();
		fixture.componentInstance.showPopover.set(false);
		await settle(fixture);
		expect(shown('first')).toBeNull();
		expect(fixture.componentInstance.changes).toEqual([true]);
	});

	it('the parent closes it while the first render finishes: the popup is not left open [root-2]', async () => {
		const fixture = TestBed.createComponent(ClosedOnMountHost);
		await settle(fixture);
		expect(shown('first')).toBeNull();
		expect(byId('trigger')?.getAttribute('aria-expanded')).toBe('false');
	});
});
