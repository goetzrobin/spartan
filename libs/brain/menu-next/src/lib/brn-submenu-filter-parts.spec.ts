import { ChangeDetectionStrategy, Component, type ElementRef, ErrorHandler, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BrnMenuImports } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';
import { renderFilterParent } from './brn-submenu-filter-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [defaultOpen]="true">
			<button brnMenuTrigger>Actions</button>
			<div brnMenuPopup *brnMenuPortal>
				<input brnMenuInput aria-label="Filter actions" />
				<div brnMenuList>
					<div brnSubmenu>
						<div brnSubmenuTrigger data-testid="submenu-trigger">Move to</div>
						<div brnMenuPopup *brnMenuPortal><input brnMenuInput aria-label="Filter folders" /></div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class InputInPlainSubmenu {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [defaultOpen]="true">
			<button brnMenuTrigger aria-haspopup="menu" data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal>
				<input brnMenuInput aria-label="Filter actions" />
				<div brnMenuList>
					<div brnSubmenu brnMenuFilterProvider>
						<div brnSubmenuTrigger aria-haspopup="menu" data-testid="submenu-trigger">Move to</div>
						<div brnMenuPopup *brnMenuPortal><input brnMenuInput aria-label="Filter folders" /></div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class OwnHasPopup {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [defaultOpen]="true" [modal]="false">
			<button brnMenuTrigger>Parent</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter parent" data-testid="input" />
				<div brnMenuList><div brnMenuItem>Parent action</div></div>
				<div brnMenu [modal]="false">
					<button brnMenuTrigger data-testid="own-trigger">Independent</button>
					<div brnMenuPopup *brnMenuPortal data-testid="own-popup">
						<div brnMenuItem data-testid="own-item">Independent action</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class IndependentMenu {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #shadow></div>
		<div brnMenu brnMenuFilterProvider orientation="horizontal" [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter actions" data-testid="input" />
				<div brnMenuList>
					<div brnMenuItem data-testid="first">First</div>
					<div brnSubmenu>
						<div brnSubmenuTrigger data-testid="more">More</div>
						<div brnMenuPopup *brnMenuPortal="let _; container: root()" data-testid="submenu">
							<div brnMenuItem>Child</div>
						</div>
					</div>
					<div brnMenuItem>Last</div>
				</div>
			</div>
		</div>
	`,
})
class ShadowSubmenu {
	private readonly _host = viewChild.required<ElementRef<HTMLElement>>('shadow');

	public root(): ShadowRoot {
		const host = this._host().nativeElement;
		return host.shadowRoot ?? host.attachShadow({ mode: 'open' });
	}
}

describe('the parts of a filter around submenus', () => {
	it('need a provider on the submenu itself [menu-165]', async () => {
		const handleError = vi.fn<(error: unknown) => void>();
		TestBed.configureTestingModule({
			providers: [{ provide: ErrorHandler, useValue: { handleError } }],
			rethrowApplicationErrors: false,
		});
		const fixture = TestBed.createComponent(InputInPlainSubmenu);
		await settle(fixture);
		get('submenu-trigger').click();
		await settle(fixture);
		const message = 'BrnMenu: brnMenuInput must be placed in the popup of a menu with brnMenuFilterProvider.';
		expect(handleError).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining(message) }));
		fixture.destroy();
	});

	it('leave a plain submenu a plain menu [menu-166, menu-360]', async () => {
		const fixture = await renderFilterParent();
		expect(get('share-trigger').getAttribute('aria-haspopup')).toBe('menu');
		await press(fixture, '{ArrowDown}{ArrowDown}{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('email'));
		expect(get('share-popup').getAttribute('role')).toBe('menu');
		expect(get('share-popup').getAttribute('aria-labelledby')).toBe(get('share-trigger').id);
		expect(document.querySelectorAll('[role="searchbox"]')).toHaveLength(1);
	});

	it('leave aria-haspopup to the app when it sets one [menu-361, menu-362]', async () => {
		const fixture = TestBed.createComponent(OwnHasPopup);
		await settle(fixture);
		expect(get('trigger').getAttribute('aria-haspopup')).toBe('menu');
		expect(get('submenu-trigger').getAttribute('aria-haspopup')).toBe('menu');
	});

	it('keep a filterable submenu in the accessibility tree [menu-193]', async () => {
		const fixture = await renderFilterParent((host) => {
			host.modal.set(true);
		});
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		for (const popup of ['folder-popup', 'popup']) {
			expect(get(popup).closest('[inert], [aria-hidden="true"]')).toBeNull();
		}
	});
});

describe('a menu of its own inside a filterable menu', () => {
	it('gives the focus back to its own trigger on Shift+Tab [menu-185]', async () => {
		const fixture = TestBed.createComponent(IndependentMenu);
		await settle(fixture);
		await until(fixture, () => expect(focused()).toBe('input'));
		get('own-trigger').focus();
		await press(fixture, '{Enter}');
		await until(fixture, () => expect(focused()).toBe('own-item'));
		await press(fixture, '{Shift>}{Tab}{/Shift}');
		await until(fixture, () => expect(find('own-popup')).toBeNull());
		expect(focused()).toBe('own-trigger');
		expect(find('popup')).not.toBeNull();
	});
});

describe('a submenu in a shadow root', () => {
	it('closes with the key along a horizontal menu, which moves on [menu-384]', async () => {
		const fixture = TestBed.createComponent(ShadowSubmenu);
		await settle(fixture);
		const submenu = () => fixture.componentInstance.root().querySelector('[data-testid="submenu"]');
		get('trigger').focus();
		await press(fixture, '{Enter}');
		await until(fixture, () => expect(focused()).toBe('input'));
		await press(fixture, '{ArrowRight}');
		await until(fixture, () => expect(get('more').hasAttribute('data-highlighted')).toBe(true));
		await press(fixture, '{ArrowDown}');
		await until(fixture, () => expect(submenu()).not.toBeNull());
		await press(fixture, '{ArrowLeft}');
		await until(fixture, () => expect(submenu()).toBeNull());
		await until(fixture, () => expect(get('first').hasAttribute('data-highlighted')).toBe(true));
		expect(focused()).toBe('input');
	});
});
