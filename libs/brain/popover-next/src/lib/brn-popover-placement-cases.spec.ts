import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverContent, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	selector: 'brn-test-child-panel',
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopoverContent data-testid="content" style="width: 120px">From a child</div>
	`,
})
class ChildPanel {}

@Component({
	selector: 'brn-test-host-directive-panel',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnPopoverContent],
	host: { 'data-testid': 'content', style: 'display: block; width: 120px' },
	template: `
		Through hostDirectives
	`,
})
class HostDirectivePanel {}

@Component({
	imports: [BrnPopoverImports, ChildPanel, HostDirectivePanel],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 80px 40px">
			<div brnPopover [keepMounted]="keepMounted()">
				@if (showTrigger()) {
					<button brnPopoverTrigger id="trigger" [style.width.px]="width()" style="display: block">Open</button>
				}
				@switch (kind()) {
					@case ('child') {
						<brn-test-child-panel *brnPopoverPortal />
					}
					@case ('host') {
						<brn-test-host-directive-panel *brnPopoverPortal />
					}
					@default {
						<div brnPopoverContent *brnPopoverPortal data-testid="content" style="width: 120px">Plain</div>
					}
				}
			</div>
		</div>
	`,
})
class PlacementHost {
	public readonly kind = signal<'plain' | 'child' | 'host'>('plain');
	public readonly keepMounted = signal(false);
	public readonly width = signal(80);
	public readonly showTrigger = signal(true);
}

const content = () => document.querySelector<HTMLElement>('[data-testid="content"]');
const trigger = () => document.getElementById('trigger');

function placedBelowTrigger(): boolean {
	const popup = content()?.getBoundingClientRect();
	const anchor = trigger()?.getBoundingClientRect();
	if (popup === undefined || anchor === undefined) return false;
	return Math.abs(popup.top - anchor.bottom) < 16 && popup.left < anchor.right && popup.right > anchor.left;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>): Promise<void> {
	trigger()?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	trigger()?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover placement of different content shapes (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function open(
		setup: (host: PlacementHost) => void = () => undefined,
	): Promise<ComponentFixture<PlacementHost>> {
		const fixture = TestBed.createComponent(PlacementHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		await press(fixture);
		return fixture;
	}

	it('positions content rendered by a child component of the template [ngp-56]', async () => {
		await open((host) => host.kind.set('child'));
		expect(content()?.textContent).toContain('From a child');
		expect(placedBelowTrigger()).toBe(true);
	});

	it('positions content applied through hostDirectives, on a component class [ngp-57, ngp-58]', async () => {
		await open((host) => host.kind.set('host'));
		expect(content()?.textContent).toContain('Through hostDirectives');
		expect(placedBelowTrigger()).toBe(true);
	});

	it('a kept-mounted popover keeps positioning after reopening [ngp-59]', async () => {
		const fixture = await open((host) => host.keepMounted.set(true));
		await press(fixture);
		fixture.componentInstance.width.set(200);
		await settle(fixture);
		await press(fixture);
		expect(placedBelowTrigger()).toBe(true);
		expect(content()?.parentElement?.style.getPropertyValue('--anchor-width')).toBe('200px');
	});

	it('the positioning CSS variables update when it repositions [ngp-36]', async () => {
		const fixture = await open();
		expect(content()?.parentElement?.style.getPropertyValue('--anchor-width')).toBe('80px');
		fixture.componentInstance.width.set(160);
		await settle(fixture);
		expect(content()?.parentElement?.style.getPropertyValue('--anchor-width')).toBe('160px');
	});

	it('keeps the popup where it was and flags it when its open trigger is removed', async () => {
		const fixture = await open();
		const top = content()?.getBoundingClientRect().top;
		fixture.componentInstance.showTrigger.set(false);
		await settle(fixture);
		window.dispatchEvent(new Event('resize'));
		await settle(fixture);
		expect(content()?.parentElement?.hasAttribute('data-anchor-hidden')).toBe(true);
		expect(content()?.getBoundingClientRect().top).toBe(top);
	});

	it('attaches to a new trigger element with the same id, as a virtual list renders it', async () => {
		const fixture = await open();
		fixture.componentInstance.showTrigger.set(false);
		await settle(fixture);
		fixture.componentInstance.width.set(160);
		fixture.componentInstance.showTrigger.set(true);
		await settle(fixture);
		expect(content()?.parentElement?.hasAttribute('data-anchor-hidden')).toBe(false);
		expect(placedBelowTrigger()).toBe(true);
		expect(content()?.parentElement?.style.getPropertyValue('--anchor-width')).toBe('160px');
	});

	it('flags the popover while its trigger is scrolled out of view [ngp-62]', async () => {
		const fixture = await open();
		expect(content()?.parentElement?.hasAttribute('data-anchor-hidden')).toBe(false);
		const spacer = document.createElement('div');
		spacer.style.height = '3000px';
		document.body.append(spacer);
		window.scrollTo(0, 2000);
		await settle(fixture);
		expect(content()?.parentElement?.hasAttribute('data-anchor-hidden')).toBe(true);
		window.scrollTo(0, 0);
		spacer.remove();
	});
});
