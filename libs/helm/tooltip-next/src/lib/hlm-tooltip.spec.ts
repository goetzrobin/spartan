import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmTooltipImports } from '../index';

@Component({
	imports: [HlmTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-tooltip style="display: block; margin: 150px" [side]="'bottom'" (openChange)="opens.push($event)">
			<button hlmTooltipTrigger [delay]="0" data-testid="trigger">Save</button>
			<hlm-tooltip-content *hlmTooltipPortal data-testid="content">
				Save the file
				<hlm-tooltip-arrow data-testid="arrow" />
			</hlm-tooltip-content>
		</hlm-tooltip>
	`,
})
class Host {
	public readonly opens: boolean[] = [];
}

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
		expect(fixture.componentInstance.opens).toEqual([true]);
		const gap = content.getBoundingClientRect().top - get('trigger').getBoundingClientRect().bottom;
		expect(Math.round(gap)).toBe(4);
		fixture.destroy();
	});
});
