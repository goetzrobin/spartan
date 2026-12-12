import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmTooltipImports } from '../index';

@Component({
	imports: [HlmTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px">
			<ng-container
				hlmTooltip
				[side]="'bottom'"
				[disableHoverablePopup]="inert()"
				(openChange)="opens.push($event)"
				(openChangeDetails)="reasons.push($event.reason)"
				(openChangeComplete)="completed.push($event)"
			>
				<button hlmTooltipTrigger [delay]="0" data-testid="trigger">Save</button>
				<hlm-tooltip-content *hlmTooltipPortal data-testid="content">
					Save the file
					<hlm-tooltip-arrow data-testid="arrow" />
				</hlm-tooltip-content>
			</ng-container>
		</div>
	`,
})
class Host {
	public readonly inert = signal(false);
	public readonly opens: boolean[] = [];
	public readonly reasons: string[] = [];
	public readonly completed: boolean[] = [];
}

@Component({
	imports: [HlmTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px">
			<ng-container hlmTooltip side="bottom" [sideOffset]="0">
				<button hlmTooltipTrigger [delay]="0" data-testid="trigger">Save</button>
				<hlm-tooltip-content *hlmTooltipPortal data-testid="content">Save the file</hlm-tooltip-content>
			</ng-container>
		</div>
	`,
})
class ZeroOffsetHost {}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	await new Promise<void>((resolve) => setTimeout(resolve, 20));
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe('HlmTooltip', () => {
	it('opens on hover with the slots, the inputs of the brain tooltip, an arrow and a 4px gap [tt-107, tt-169, ngtt-1, ngtt-73, ngtt-79, ngtt-95]', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture);

		const content = get('content');
		expect(content.getAttribute('data-slot')).toBe('tooltip-content');
		expect(content.getAttribute('role')).toBe('tooltip');
		expect(get('trigger').getAttribute('data-slot')).toBe('tooltip-trigger');
		expect(content.getAttribute('data-side')).toBe('bottom');
		expect(get('arrow').getAttribute('data-side')).toBe('bottom');
		expect(content.className).toContain('spartan-tooltip-content');
		expect(content.className).toContain('spartan-tooltip-content-logical');
		expect(get('arrow').className).toContain('spartan-tooltip-arrow-logical');
		expect(fixture.componentInstance.opens).toEqual([true]);
		const gap = content.getBoundingClientRect().top - get('trigger').getBoundingClientRect().bottom;
		expect(Math.round(gap)).toBe(4);
		fixture.destroy();
	});

	it('passes the outputs of the brain tooltip on, with its reasons, and the disableHoverablePopup input', async () => {
		const fixture = TestBed.createComponent(Host);
		fixture.componentInstance.inert.set(true);
		await settle(fixture);
		get('trigger').focus();
		await settle(fixture);
		expect(getComputedStyle(get('content')).pointerEvents).toBe('none');
		get('trigger').click();
		await settle(fixture);
		expect(document.querySelector('[data-testid="content"]')).toBeNull();
		expect(fixture.componentInstance.opens).toEqual([true, false]);
		expect(fixture.componentInstance.reasons).toEqual(['trigger-focus', 'trigger-press']);
		expect(fixture.componentInstance.completed).toEqual([true, false]);
		fixture.destroy();
	});

	it('puts the tooltip against the trigger with an explicit sideOffset of 0 over its default of 4 [old-tip-20]', async () => {
		const fixture = TestBed.createComponent(ZeroOffsetHost);
		await settle(fixture);
		get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture);
		const gap = get('content').getBoundingClientRect().top - get('trigger').getBoundingClientRect().bottom;
		expect(Math.round(gap)).toBe(0);
		fixture.destroy();
	});
});
