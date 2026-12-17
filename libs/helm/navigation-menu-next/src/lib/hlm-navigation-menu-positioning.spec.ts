import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmNavigationMenuImports } from '../index';

@Component({
	imports: [HlmNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="position: fixed; top: 0; left: 40px">
			<nav hlmNavigationMenu aria-label="Main" side="top" [sideCollision]="collision()">
				<ul hlmNavigationMenuList>
					<li hlmNavigationMenuItem value="products">
						<button hlmNavigationMenuTrigger data-testid="products">Products</button>
						<hlm-navigation-menu-content><a hlmNavigationMenuLink href="#one">One</a></hlm-navigation-menu-content>
					</li>
				</ul>
				<hlm-navigation-menu-popup *hlmNavigationMenuPortal data-testid="popup" />
			</nav>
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
	document.querySelector<HTMLElement>('[data-testid="products"]')?.click();
	fixture.detectChanges();
	await fixture.whenStable();
	const popup = document.querySelector('[data-testid="popup"]');
	await vi.waitFor(() => {
		expect(popup?.hasAttribute('data-side')).toBe(true);
	});
	return popup?.getAttribute('data-side');
}

describe('HlmNavigationMenu positioning inputs reach the popup', () => {
	it('flips a popup without room above its trigger to the bottom', async () => {
		expect(await sideOfPopup(undefined)).toBe('bottom');
	});

	it('keeps the popup above its trigger with sideCollision="none"', async () => {
		expect(await sideOfPopup('none')).toBe('top');
	});
});
