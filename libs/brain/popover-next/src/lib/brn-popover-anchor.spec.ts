import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="display: flex; justify-content: space-between; padding: 40px">
			<div brnPopover [anchor]="useAnchor() ? anchor : null">
				<button brnPopoverTrigger id="trigger">Open</button>
				<div brnPopoverContent *brnPopoverPortal data-testid="content" style="width: 80px">Popup</div>
			</div>
			<div #anchor id="anchor" style="width: 60px; height: 30px; margin-top: 120px">Anchor</div>
		</div>
	`,
})
class AnchorHost {
	public readonly useAnchor = signal(true);
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [keepMounted]="keepMounted()" [anchor]="useAnchor() ? anchor : null">
			<button brnPopoverTrigger id="moving" [style.margin-top.px]="top()" style="width: 100px; height: 40px">
				Open
			</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content" style="width: 80px">Popup</div>
		</div>
		<div #anchor id="custom-anchor" style="width: 50px; height: 50px">Anchor</div>
	`,
})
class MovingHost {
	public readonly top = signal(0);
	public readonly keepMounted = signal(false);
	public readonly useAnchor = signal(false);
}

const byId = (id: string) => document.getElementById(id);
const content = () => document.querySelector<HTMLElement>('[data-testid="content"]');

function placedBelow(id: string): boolean {
	const popup = content()?.getBoundingClientRect();
	const target = byId(id)?.getBoundingClientRect();
	if (popup === undefined || target === undefined) return false;
	return Math.abs(popup.top - target.bottom) < 16 && popup.left < target.right && popup.right > target.left;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	byId(id)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	byId(id)?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover anchor (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function open(useAnchor: boolean): Promise<ComponentFixture<AnchorHost>> {
		const fixture = TestBed.createComponent(AnchorHost);
		fixture.componentInstance.useAnchor.set(useAnchor);
		await settle(fixture);
		await press(fixture, 'trigger');
		return fixture;
	}

	it('positions against a given anchor element [ngp-37]', async () => {
		await open(true);
		expect(placedBelow('anchor')).toBe(true);
		expect(placedBelow('trigger')).toBe(false);
	});

	it('falls back to the trigger when the anchor is null [ngp-38]', async () => {
		await open(false);
		expect(placedBelow('trigger')).toBe(true);
	});

	it('moves an open popover to a newly bound anchor, and a press on it counts as inside [ngp-39]', async () => {
		const fixture = await open(false);
		fixture.componentInstance.useAnchor.set(true);
		await settle(fixture);
		expect(placedBelow('anchor')).toBe(true);
		await press(fixture, 'anchor');
		expect(content()).not.toBeNull();
		expect(byId('trigger')?.getAttribute('aria-expanded')).toBe('true');
	});

	describe.each([false, true])('with keepMounted %s', (keepMounted) => {
		it('stays anchored when the trigger moves while open [positioner-3-4]', async () => {
			const fixture = TestBed.createComponent(MovingHost);
			fixture.componentInstance.keepMounted.set(keepMounted);
			await settle(fixture);
			await press(fixture, 'moving');
			expect(placedBelow('moving')).toBe(true);
			const before = content()?.getBoundingClientRect().top ?? 0;
			fixture.componentInstance.top.set(100);
			await settle(fixture);
			await settle(fixture);
			expect(placedBelow('moving')).toBe(true);
			expect((content()?.getBoundingClientRect().top ?? 0) - before).toBeCloseTo(100, 0);
		});
	});

	it('watches the size of a custom anchor of a kept-mounted popover [positioner-6]', async () => {
		const observe = vi.spyOn(ResizeObserver.prototype, 'observe');
		try {
			const fixture = TestBed.createComponent(MovingHost);
			fixture.componentInstance.keepMounted.set(true);
			fixture.componentInstance.useAnchor.set(true);
			await settle(fixture);
			await press(fixture, 'moving');
			expect(observe.mock.calls.map(([target]) => target)).toContain(byId('custom-anchor'));
		} finally {
			observe.mockRestore();
		}
	});
});
