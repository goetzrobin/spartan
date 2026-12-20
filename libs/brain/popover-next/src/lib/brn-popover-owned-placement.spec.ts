import { ChangeDetectionStrategy, Component, Directive, inject, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Directive({ selector: '[brnTestOwnsPlacement]', exportAs: 'brnTestOwnsPlacement' })
class TestOwnsPlacement {
	private readonly _popover = inject(BrnPopover);
	public readonly passes = signal(0);
	public readonly givesBack = signal(false);
	public readonly afterGivingBack: string[] = [];

	constructor() {
		this._popover.behavior.use({
			ownsPlacement: () => 'always',
			announced: (announcement) => {
				if (announcement.type !== 'announce-positioned') return;
				this.passes.update((count) => count + 1);
				if (!this.givesBack()) return;
				this.giveBack();
				queueMicrotask(() => {
					const placed = this._popover.parts.positioner();
					this.afterGivingBack.push(placed?.style.transform ?? '', placed?.getAttribute('data-side') ?? '');
				});
			},
		});
	}

	public giveBack(): void {
		this._popover.behaviorPlacementChanged(false);
	}
}

@Component({
	imports: [BrnPopoverImports, TestOwnsPlacement],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 120px">
			<div brnPopover brnTestOwnsPlacement #owner="brnTestOwnsPlacement">
				<button brnPopoverTrigger data-testid="trigger" style="width: 140px">Open</button>
				<div brnPopoverPopup *brnPopoverPortal data-testid="popup" style="width: var(--anchor-width)">
					Passes {{ owner.passes() }}
				</div>
			</div>
		</div>
	`,
})
class OwnedPlacementHost {}

const get = (id: string) => {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
};

const positioner = () => {
	const element = get('popup').closest<HTMLElement>('[data-brn-popover-positioner]');
	if (element === null) throw new Error('no positioner');
	return element;
};

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

describe.each(brnChangeDetectionModes)('BrnPopover placement owned by a behavior (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('measures the anchor but leaves the coordinates of the positioner to the behavior', async () => {
		const fixture = TestBed.createComponent(OwnedPlacementHost);
		await settle(fixture);
		get('trigger').click();
		await settle(fixture);

		expect(positioner().style.transform).toBe('');
		expect(positioner().style.getPropertyValue('--anchor-width')).toBe('140px');
		expect(positioner().getAttribute('data-side')).toBe('none');
		expect(get('popup').getAttribute('data-side')).toBe('none');
		expect(get('popup').textContent).not.toContain('Passes 0');
		fixture.destroy();
	});

	it('places the positioner in the same pass in which the behavior gives the placement back', async () => {
		const fixture = TestBed.createComponent(OwnedPlacementHost);
		const owner = fixture.debugElement.query((node) => node.providerTokens.includes(TestOwnsPlacement));
		const behavior = owner.injector.get(TestOwnsPlacement);
		behavior.givesBack.set(true);
		await settle(fixture);
		get('trigger').click();
		await settle(fixture);

		expect(behavior.afterGivingBack[0]).toContain('translate(');
		expect(behavior.afterGivingBack[1]).toBe('bottom');
		fixture.destroy();
	});

	it('keeps coordinates the behavior wrote and places the positioner again once the behavior gives it back', async () => {
		const fixture = TestBed.createComponent(OwnedPlacementHost);
		await settle(fixture);
		get('trigger').click();
		await settle(fixture);
		positioner().style.left = '37px';
		window.dispatchEvent(new Event('scroll'));
		await settle(fixture);
		expect(positioner().style.left).toBe('37px');
		expect(positioner().style.transform).toBe('');

		const owner = fixture.debugElement.query((node) => node.providerTokens.includes(TestOwnsPlacement));
		owner.injector.get(TestOwnsPlacement).giveBack();
		await settle(fixture);

		expect(positioner().style.left).toBe('0px');
		expect(positioner().style.transform).toContain('translate(');
		expect(positioner().getAttribute('data-side')).toBe('bottom');
		expect(get('popup').getAttribute('data-side')).toBe('bottom');
		fixture.destroy();
	});
});
