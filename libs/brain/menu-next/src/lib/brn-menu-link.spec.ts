import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterLink, provideRouter } from '@angular/router';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { focused, get, settle } from './brn-menu-testing.test';

@Component({
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<p>page</p>
	`,
})
class Page {}

@Component({
	imports: [BrnMenuImports, RouterLink],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [open]="true">
			<button brnMenuTrigger>Open</button>
			<div brnMenuPopup *brnMenuPortal>
				<a brnMenuItem routerLink="/" data-testid="one">Item One</a>
				<a brnMenuItem routerLink="/two" data-testid="two">Item Two</a>
			</div>
		</div>
	`,
})
class LinkHost {}

describe('BrnMenu link items', () => {
	let fixture: ComponentFixture<LinkHost>;
	let router: Router;

	beforeEach(async () => {
		TestBed.configureTestingModule({
			providers: [
				provideRouter([
					{ path: '', component: Page },
					{ path: 'two', component: Page },
				]),
			],
		});
		router = TestBed.inject(Router);
		await router.navigateByUrl('/');
		fixture = TestBed.createComponent(LinkHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	it('react-router <Link> activates with Enter and Space [menu-408]', async () => {
		get('two').focus();
		await press('{Enter}');
		expect(router.url).toBe('/two');
		get('one').focus();
		await press('{Enter}');
		expect(router.url).toBe('/');
		get('two').focus();
		await press(' ');
		expect(router.url).toBe('/two');
	});

	it('does not navigate when Space is pressed during an active typeahead session [menu-409]', async () => {
		get('one').focus();
		await press('Item T');
		expect(focused()).toBe('two');
		expect(router.url).toBe('/');
		await press(' ');
		expect(router.url).toBe('/');
	});
});
