import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import { type BrnScrollBehavior, provideBrnPopoverConfig } from './settings/brn-popover-settings';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="height: 3000px">
			<div brnPopover [scrollBehavior]="scrollBehavior()" (openChangeDetails)="changes.push($event)">
				<button brnPopoverTrigger data-testid="trigger">Open</button>
				<div brnPopoverContent *brnPopoverPortal data-testid="content">
					<div data-testid="list" style="height: 60px; overflow: auto">
						<div style="height: 400px">Long list</div>
					</div>
				</div>
			</div>
			<div data-testid="box" style="height: 80px; overflow: auto">
				<div style="height: 400px">Scrolling box</div>
			</div>
		</div>
	`,
})
class ScrollHost {
	public readonly scrollBehavior = signal<BrnScrollBehavior | undefined>(undefined);
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

function byTestId(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

async function frames(fixture: ComponentFixture<unknown>, count = 3): Promise<void> {
	for (let pass = 0; pass < count; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function scroll(fixture: ComponentFixture<unknown>, element: Element | Window): Promise<void> {
	if (element instanceof Window) element.scrollTo(0, 40);
	else element.scrollTop = 40;
	await new Promise<void>((resolve) => setTimeout(resolve, 50));
	await frames(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover scroll behavior (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function openWith(behavior: BrnScrollBehavior | undefined): Promise<ComponentFixture<ScrollHost>> {
		const fixture = TestBed.createComponent(ScrollHost);
		fixture.componentInstance.scrollBehavior.set(behavior);
		await frames(fixture);
		const trigger = byTestId('trigger');
		trigger?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		trigger?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await frames(fixture);
		expect(byTestId('content')).not.toBeNull();
		return fixture;
	}

	afterEach(() => {
		window.scrollTo(0, 0);
	});

	it('stays open when the page scrolls by default', async () => {
		const fixture = await openWith('reposition');
		await scroll(fixture, window);
		expect(byTestId('content')).not.toBeNull();
	});

	it('closes when the page scrolls with scrollBehavior close [ngp-60]', async () => {
		const fixture = await openWith('close');
		await scroll(fixture, window);
		expect(byTestId('content')).toBeNull();
		expect(fixture.componentInstance.changes.at(-1)).toMatchObject({ open: false, reason: 'scroll' });
	});

	it('closes when another scrolling container scrolls', async () => {
		const fixture = await openWith('close');
		await scroll(fixture, byTestId('box') as HTMLElement);
		expect(byTestId('content')).toBeNull();
	});

	it('stays open when the content itself scrolls', async () => {
		const fixture = await openWith('close');
		await scroll(fixture, byTestId('list') as HTMLElement);
		expect(byTestId('content')).not.toBeNull();
	});

	it('locks page scroll while open with scrollBehavior block, without a backdrop', async () => {
		const fixture = await openWith('block');
		expect(document.documentElement.style.overflow).toBe('hidden');
		expect(document.querySelector('[data-brn-popover-backdrop]')).toBeNull();
		expect(document.querySelector('[inert]')).toBeNull();
		byTestId('trigger')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		byTestId('trigger')?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await frames(fixture);
		expect(byTestId('content')).toBeNull();
		expect(document.documentElement.style.overflow).toBe('');
	});

	it('does not lock page scroll by default', async () => {
		await openWith('reposition');
		expect(document.documentElement.style.overflow).toBe('');
	});

	it('waits for a lock someone else holds on <html> to go, then locks and restores the longhands', async () => {
		const { style } = document.documentElement;
		style.overflowX = 'hidden';
		style.overflowY = 'hidden';
		const fixture = await openWith('block');
		style.removeProperty('overflow-x');
		style.removeProperty('overflow-y');
		await frames(fixture, 1);
		expect([style.overflowX, style.overflowY]).toEqual(['hidden', 'hidden']);
		fixture.destroy();
		expect([style.overflowX, style.overflowY]).toEqual(['', '']);
	});

	it('locks <html> when a <body> lock does not hold the page, and gives its overflow-y back', async () => {
		const { style } = document.documentElement;
		style.overflowY = 'scroll';
		document.body.style.overflowY = 'hidden';
		const fixture = await openWith('block');
		expect([style.overflowX, style.overflowY]).toEqual(['hidden', 'hidden']);
		fixture.destroy();
		expect([style.overflowX, style.overflowY]).toEqual(['', 'scroll']);
		style.removeProperty('overflow-y');
		document.body.style.removeProperty('overflow-y');
	});

	it('restores page scroll when a blocking popover is destroyed while open', async () => {
		const fixture = await openWith('block');
		expect(document.documentElement.style.overflow).toBe('hidden');
		fixture.destroy();
		expect(document.documentElement.style.overflow).toBe('');
	});
});

describe.each(brnChangeDetectionModes)('BrnPopover scroll behavior from the config (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provideBrnPopoverConfig({ scrollBehavior: 'close' })] });
	});

	afterEach(() => {
		window.scrollTo(0, 0);
	});

	async function open(behavior: BrnScrollBehavior | undefined): Promise<ComponentFixture<ScrollHost>> {
		const fixture = TestBed.createComponent(ScrollHost);
		fixture.componentInstance.scrollBehavior.set(behavior);
		await frames(fixture);
		const trigger = byTestId('trigger');
		trigger?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		trigger?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await frames(fixture);
		return fixture;
	}

	it('closes on scroll when only the config asks for it', async () => {
		const fixture = await open(undefined);
		await scroll(fixture, window);
		expect(byTestId('content')).toBeNull();
	});

	it('lets the template input win over the config', async () => {
		const fixture = await open('reposition');
		await scroll(fixture, window);
		expect(byTestId('content')).not.toBeNull();
	});
});
