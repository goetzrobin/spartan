import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnNavigationMenuImports } from '../index';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu>
			<ul brnNavigationMenuList>
				<li brnNavigationMenuItem value="kept">
					<button brnNavigationMenuTrigger>Kept</button>
					<ng-template brnNavigationMenuContent keepMounted>
						<p id="kept-content"><a brnNavigationMenuLink href="#kept">Kept link</a></p>
					</ng-template>
				</li>
				<li brnNavigationMenuItem value="plain">
					<button brnNavigationMenuTrigger>Plain</button>
					<ng-template brnNavigationMenuContent>
						<p id="plain-content"><a brnNavigationMenuLink href="#plain">Plain link</a></p>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup id="popup">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
	`,
})
class ServerApp {}

function render(): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				ServerApp,
				{ providers: [provideServerRendering(), provideZonelessChangeDetection()] },
				context,
			),
		{ document: '<html><head></head><body><brn-test-server-app></brn-test-server-app></body></html>', url: '/' },
	);
}

describe('BrnNavigationMenu on the server', () => {
	it('renders content with keepMounted hidden in the closed menu [nav-2]', async () => {
		const html = await render();
		expect(html.match(/id="kept-content"/g)?.length).toBe(1);
		expect(html).toMatch(/<brn-navigation-menu-kept-panel hidden=""[^>]*><p id="kept-content"/);
		expect(html).toContain('Kept link');
		expect(html).not.toContain('id="popup"');
	});

	it('renders no content without keepMounted in the closed menu [nav-3]', async () => {
		const html = await render();
		expect(html).toContain('id="kept-content"');
		expect(html).not.toContain('plain-content');
		expect(html).not.toContain('Plain link');
	});
});
