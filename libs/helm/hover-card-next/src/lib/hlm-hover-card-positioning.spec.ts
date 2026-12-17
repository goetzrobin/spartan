import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmHoverCardImports } from '../index';

@Component({
	imports: [HlmHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="position: fixed; top: 0; left: 40px">
			<div hlmHoverCard defaultOpen side="top" [sideCollision]="collision()">
				<a hlmHoverCardTrigger href="#profile">&#64;spartan</a>
				<hlm-hover-card-content *hlmHoverCardPortal data-testid="popup">The Angular UI library</hlm-hover-card-content>
			</div>
		</div>
	`,
})
class Positioned {
	public readonly collision = signal<'none' | undefined>(undefined);
}

async function sideOfPopup(collision: 'none' | undefined): Promise<string | null | undefined> {
	const fixture = TestBed.createComponent(Positioned);
	fixture.componentInstance.collision.set(collision);
	fixture.detectChanges();
	await fixture.whenStable();
	const popup = document.querySelector('[data-testid="popup"]');
	await vi.waitFor(() => {
		expect(popup?.hasAttribute('data-side')).toBe(true);
	});
	return popup?.getAttribute('data-side');
}

describe('HlmHoverCard positioning inputs reach the popup', () => {
	it('flips a popup without room above its trigger to the bottom', async () => {
		expect(await sideOfPopup(undefined)).toBe('bottom');
	});

	it('keeps the popup above its trigger with sideCollision="none"', async () => {
		expect(await sideOfPopup('none')).toBe('top');
	});
});
