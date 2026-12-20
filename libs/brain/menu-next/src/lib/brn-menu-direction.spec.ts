import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { page, userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, hover, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div dir="rtl" style="padding: 40px 300px">
			<div brnMenu [modal]="false" [defaultOpen]="rootDefault()">
				<button brnMenuTrigger data-testid="trigger">File</button>
				<div brnMenuPopup *brnMenuPortal data-testid="menu" style="min-width: 120px; background: white">
					<div brnMenuItem data-testid="new">New</div>
					<ng-container brnSubmenu [defaultOpen]="shareDefault()">
						<div brnSubmenuTrigger data-testid="share" [delay]="40">Share</div>
						<div brnMenuPopup *brnMenuPortal data-testid="share-menu" style="min-width: 120px; background: white">
							<div brnMenuItem data-testid="mail">Mail</div>
							<div brnMenuItem data-testid="link">Link</div>
						</div>
					</ng-container>
				</div>
			</div>
		</div>
	`,
})
class Host {
	public readonly rootDefault = signal(false);
	public readonly shareDefault = signal(false);
}

describe('BrnMenu text direction', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	async function create(setup: (host: Host) => void = () => undefined): Promise<void> {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		setup(host);
		await settle(fixture);
	}

	afterEach(() => {
		fixture.destroy();
	});

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	it('uses the rtl keys in a submenu the pointer opened inside rtl', async () => {
		await create();
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		hover(get('share'));
		await until(fixture, () => expect(find('share-menu')).not.toBeNull());
		expect(get('share-menu').getAttribute('dir')).toBe('rtl');

		get('share').focus();
		await press('{ArrowRight}');
		expect(focused()).toBe('share');
		await press('{ArrowLeft}');
		expect(focused()).toBe('mail');
		await press('{ArrowLeft}');
		expect(focused()).toBe('mail');
		await press('{ArrowRight}');
		expect(find('share-menu')).toBeNull();
		expect(focused()).toBe('share');
	});

	it('uses the rtl keys in a submenu that is open by default inside rtl', async () => {
		await create((h) => {
			h.rootDefault.set(true);
			h.shareDefault.set(true);
		});
		await until(fixture, () => expect(find('share-menu')).not.toBeNull());
		expect(get('menu').getAttribute('dir')).toBe('rtl');
		expect(get('share-menu').getAttribute('dir')).toBe('rtl');

		get('mail').focus();
		await press('{ArrowLeft}');
		expect(get('share-menu').hasAttribute('data-open')).toBe(true);
		expect(focused()).toBe('mail');
		await press('{ArrowRight}');
		expect(find('share-menu')).toBeNull();
	});

	it('uses the rtl keys in a menu that is open by default inside rtl', async () => {
		await create((h) => h.rootDefault.set(true));
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		expect(get('menu').getAttribute('dir')).toBe('rtl');

		get('share').focus();
		await press('{ArrowRight}');
		expect(find('share-menu')).toBeNull();
		await press('{ArrowLeft}');
		expect(focused()).toBe('mail');
		expect(get('share-menu').getAttribute('dir')).toBe('rtl');
	});
});
