import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmNavigationMenuImports } from '../index';

@Component({
	imports: [HlmNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #target data-testid="target"></div>
		<nav hlmNavigationMenu aria-label="Main">
			<ul hlmNavigationMenuList>
				<li hlmNavigationMenuItem value="products">
					<button hlmNavigationMenuTrigger data-testid="products">Products</button>
					<hlm-navigation-menu-content>
						<a hlmNavigationMenuLink href="#one">One</a>
					</hlm-navigation-menu-content>
				</li>
				<li hlmNavigationMenuItem>
					<a hlmNavigationMenuLink href="#about" [disabled]="disabled" data-testid="about">About</a>
				</li>
			</ul>
			<hlm-navigation-menu-popup *hlmNavigationMenuPortal="let ctx; container: target" data-testid="popup" />
		</nav>
	`,
})
class ForwardsHost {
	public readonly disabled = true;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
	fixture.detectChanges();
}

describe('HlmNavigationMenu forwards', () => {
	it('forwards link disabled and the portal container', async () => {
		const fixture = TestBed.createComponent(ForwardsHost);
		await settle(fixture);
		const about = document.querySelector<HTMLElement>('[data-testid="about"]');
		expect(about?.getAttribute('aria-disabled')).toBe('true');
		document.querySelector<HTMLElement>('[data-testid="products"]')?.click();
		await settle(fixture);
		const popup = document.querySelector('[data-testid="popup"]');
		expect(popup).not.toBeNull();
		expect(document.querySelector('[data-testid="target"]')?.contains(popup)).toBe(true);
		fixture.destroy();
	});
});
