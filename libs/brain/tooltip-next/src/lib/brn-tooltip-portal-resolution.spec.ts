import { ChangeDetectionStrategy, Component, input, inputBinding } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnTooltipImports } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTooltip [open]="true">
			<div brnTooltipPopup *brnTooltipPortal="let ctx; container: null" data-testid="popup">Popup</div>
		</div>
	`,
})
class EmptyContainerHost {}

@Component({
	selector: 'brn-tooltip-nested-level',
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #box data-testid="nested-container">
			<div brnTooltip [open]="true">
				<div brnTooltipPopup *brnTooltipPortal="let ctx; container: box" data-testid="nested-popup">
					@if (remaining() > 1) {
						<brn-tooltip-nested-level [remaining]="remaining() - 1" />
					} @else {
						<div data-testid="leaf"></div>
					}
				</div>
			</div>
		</div>
	`,
})
class NestedLevel {
	public readonly remaining = input.required<number>();
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

async function settleUntil(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let pass = 0; pass < 40 && !done(); pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
	expect(done()).toBe(true);
}

function mountedNode(popup: Element): Element | null {
	return popup.closest('brn-popover-positioner') ?? popup;
}

describe('BrnTooltip portal container resolution', () => {
	it('renders the popup in the default container when a template reference stays empty [tt-247]', async () => {
		const fixture = TestBed.createComponent(EmptyContainerHost);
		await settleUntil(fixture, () => find('popup') !== null);

		const popup = find('popup');
		expect(popup === null ? null : mountedNode(popup)?.parentElement).toBe(document.body);
		fixture.destroy();
	});

	it('mounts deeply nested popups inside the template references of their ancestors [tt-249]', async () => {
		const fixture = TestBed.createComponent(NestedLevel, { bindings: [inputBinding('remaining', () => 18)] });
		await settleUntil(fixture, () => find('leaf') !== null);

		const popups = Array.from(document.querySelectorAll('[data-testid="nested-popup"]'));
		const containers = Array.from(document.querySelectorAll('[data-testid="nested-container"]'));
		expect(popups).toHaveLength(18);
		expect(popups.map((popup) => mountedNode(popup)?.parentElement)).toEqual(containers);
		fixture.destroy();
	}, 20_000);
});
