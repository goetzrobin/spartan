import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [defaultOpen]="true" [modal]="false">
			<button brnMenuTrigger>Open menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnSubmenu>
					<div brnSubmenuTrigger [openOnHover]="false" data-testid="more">More</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu"><div brnMenuItem data-testid="alpha">Alpha</div></div>
				</div>
			</div>
		</div>
	`,
})
class SubmenuHost {}

describe('the expanded state of a submenu trigger', () => {
	let fixture: ComponentFixture<SubmenuHost>;

	async function renderOn(platform: string): Promise<void> {
		vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
		fixture = TestBed.createComponent(SubmenuHost);
		await settle(fixture);
		await until(fixture, () => expect(focused()).toBe('popup'));
		expect(get('more').getAttribute('aria-expanded')).toBe('false');
	}

	async function openWith(key: string): Promise<void> {
		await press(fixture, '{ArrowDown}');
		await press(fixture, `{${key}}`);
		await until(fixture, () => expect(focused()).toBe('alpha'));
	}

	afterEach(() => {
		vi.restoreAllMocks();
		fixture.destroy();
	});

	it('is left out on a Mac when ArrowRight opens the submenu, so VoiceOver reads the item [menu-539]', async () => {
		await renderOn('MacIntel');
		await openWith('ArrowRight');
		expect(get('more').hasAttribute('aria-expanded')).toBe(false);
		expect(get('more').getAttribute('aria-haspopup')).toBe('menu');
		await press(fixture, '{ArrowLeft}');
		await until(fixture, () => expect(find('submenu')).toBeNull());
		expect(get('more').getAttribute('aria-expanded')).toBe('false');
	});

	it('is left out on an iPhone when Enter opens the submenu [menu-540]', async () => {
		await renderOn('iPhone');
		await openWith('Enter');
		expect(get('more').hasAttribute('aria-expanded')).toBe(false);
	});

	it('stays on a Mac when a pointer opens the submenu [menu-541]', async () => {
		await renderOn('MacIntel');
		await userEvent.click(get('more'));
		await until(fixture, () => expect(find('submenu')).not.toBeNull());
		expect(get('more').getAttribute('aria-expanded')).toBe('true');
	});

	it('stays on another system when a key opens the submenu', async () => {
		await renderOn('Win32');
		await openWith('ArrowRight');
		expect(get('more').getAttribute('aria-expanded')).toBe('true');
	});
});
