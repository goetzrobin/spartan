import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { injectBrnPopover } from '@spartan-ng/brain/popover-next';
import { HlmDialogImports } from '@spartan-ng/helm/dialog-next';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu-next';
import { HlmContextMenuImports, provideHlmContextMenuConfig } from '../index';

@Directive({
	selector: '[hlmTestRead]',
	host: { '[attr.data-settings]': '_text()' },
})
class ReadSettings {
	private readonly _settings = injectBrnPopover().settings;
	protected _text(): string {
		const { side, align, sideOffset, alignOffset, fallbackAxisSide } = this._settings;
		return [side(), align(), sideOffset(), alignOffset(), fallbackAxisSide()].join(' ');
	}
}

@Component({
	imports: [HlmContextMenuImports, HlmDialogImports, HlmDropdownMenuImports, ReadSettings],
	providers: [provideHlmContextMenuConfig({ side: 'top', align: 'end', sideOffset: 20, alignOffset: 7 })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmDropdownMenu hlmTestRead data-testid="menu">
			<div hlmDropdownMenuSub hlmTestRead data-testid="submenu">
				<div hlmDropdownMenuSub hlmTestRead data-testid="submenu-in-submenu"></div>
			</div>
		</div>
		<div hlmContextMenu hlmTestRead data-testid="context-menu">
			<div hlmDropdownMenu hlmTestRead data-testid="menu-in-context-menu"></div>
		</div>
		<div hlmDialog>
			<div hlmDropdownMenu hlmTestRead data-testid="menu-in-dialog"></div>
		</div>
	`,
})
class NestedHost {}

describe('positions of menus inside another popup', () => {
	it.each([
		{ id: 'context-menu', settings: 'top end 20 7 none' },
		{ id: 'menu', settings: 'bottom start 4 0 none' },
		{ id: 'menu-in-context-menu', settings: 'bottom start 4 0 none' },
		{ id: 'menu-in-dialog', settings: 'bottom start 4 0 none' },
		{ id: 'submenu', settings: 'inline-end start 0 -4 end' },
		{ id: 'submenu-in-submenu', settings: 'inline-end start 0 -4 end' },
	])('$id: $settings', ({ id, settings }) => {
		const fixture = TestBed.createComponent(NestedHost);
		fixture.detectChanges();
		expect(document.querySelector(`[data-testid="${id}"]`)?.getAttribute('data-settings')).toBe(settings);
		fixture.destroy();
	});
});
