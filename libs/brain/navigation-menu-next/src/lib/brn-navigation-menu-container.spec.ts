import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnNavigationMenuImports } from '../index';
import { find, get, settle } from './brn-navigation-menu-testing.test';

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div id="nav-container-a"></div>
		<div id="nav-container-b"></div>
		<nav brnNavigationMenu>
			<ul brnNavigationMenuList>
				<li brnNavigationMenuItem value="products">
					<button brnNavigationMenuTrigger data-testid="trigger-products">Products</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="content-products">Products content</div>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal="let ctx; container: container()" brnNavigationMenuPopup data-testid="popup">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
	`,
})
class ContainerHost {
	public readonly container = signal('#nav-container-a');
}

function contentIn(selector: string): Element | null {
	return document.querySelector(selector)?.querySelector('[data-testid="content-products"]') ?? null;
}

describe('BrnNavigationMenu portal container', () => {
	let fixture: ComponentFixture<ContainerHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ContainerHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('renders the content into the container the portal names [ngnav-51]', async () => {
		get('trigger-products').click();
		await settle(fixture, 50);
		expect(contentIn('#nav-container-a')).not.toBeNull();
	});

	it('renders the content into the updated container when the container changes between opens [ngnav-52]', async () => {
		get('trigger-products').click();
		await settle(fixture, 50);
		expect(contentIn('#nav-container-a')).not.toBeNull();
		get('trigger-products').click();
		await vi.waitFor(() => {
			expect(find('content-products')).toBeNull();
		});
		fixture.componentInstance.container.set('#nav-container-b');
		await settle(fixture);
		get('trigger-products').click();
		await settle(fixture, 50);
		expect(contentIn('#nav-container-b')).not.toBeNull();
		expect(contentIn('#nav-container-a')).toBeNull();
	});
});
