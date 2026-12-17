import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmHoverCardImports } from '../index';

@Component({
	imports: [HlmHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 200px">
			<ng-container hlmHoverCard [side]="'top'" (openChange)="opens.push($event)">
				<a hlmHoverCardTrigger href="#profile" [delay]="0" [closeDelay]="0" data-testid="trigger">&#64;spartan</a>
				<hlm-hover-card-content *hlmHoverCardPortal data-testid="content" style="display: block">
					The Angular UI library
				</hlm-hover-card-content>
			</ng-container>
		</div>
	`,
})
class Host {
	public readonly opens: boolean[] = [];
}

@Component({
	imports: [HlmHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmHoverCard>
			<a hlmHoverCardTrigger href="#profile" disabled [delay]="0" data-testid="trigger">&#64;spartan</a>
			<hlm-hover-card-content *hlmHoverCardPortal data-testid="content">The Angular UI library</hlm-hover-card-content>
		</ng-container>
	`,
})
class DisabledHost {}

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

describe('HlmHoverCard', () => {
	it('opens on hover with the slots, the inputs of the brain hover card and a 4px gap [ngpc-26]', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture);

		const content = get('content');
		expect(content.getAttribute('data-slot')).toBe('hover-card-content');
		expect(get('trigger').getAttribute('data-slot')).toBe('hover-card-trigger');
		expect(content.getAttribute('data-side')).toBe('top');
		expect(content.className).toContain('spartan-hover-card-content');
		expect(content.className).toContain('spartan-hover-card-content-logical');
		expect(fixture.componentInstance.opens).toEqual([true]);
		const gap = get('trigger').getBoundingClientRect().top - content.getBoundingClientRect().bottom;
		expect(Math.round(gap)).toBe(4);
		fixture.destroy();
	});

	it('passes disabled on to the trigger, which then does not open [ngpc-20, ngpc-21]', async () => {
		const fixture = TestBed.createComponent(DisabledHost);
		await settle(fixture);
		expect(get('trigger').getAttribute('data-disabled')).toBe('');
		get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture);
		expect(document.querySelector('[data-testid="content"]')).toBeNull();
		fixture.destroy();
	});
});
