import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnContextMenu } from '@spartan-ng/brain/context-menu-next';
import { BrnDialog } from '@spartan-ng/brain/dialog-next';
import { BrnMenu, BrnSubmenu } from '@spartan-ng/brain/menu-next';
import { BrnNavigationMenu } from '@spartan-ng/brain/navigation-menu-next';
import {
	injectBrnPopover,
	provideBrnPopoverConfig,
	provideBrnPopoverConfigLayer,
} from '@spartan-ng/brain/popover-next';
import { BrnMenubar } from './brn-menubar';
import { BrnMenubarMenu } from './brn-menubar-menu';

@Directive({
	selector: '[brnTestRead]',
	host: { '[attr.data-settings]': '_text()' },
})
class ReadSettings {
	private readonly _settings = injectBrnPopover().settings;
	protected _text(): string {
		const { side, align, sideOffset, alignOffset, fallbackAxisSide } = this._settings;
		return [side(), align(), sideOffset(), alignOffset(), fallbackAxisSide()].join(' ');
	}
}

@Directive({
	selector: '[brnTestFileDefault]',
	providers: [provideBrnPopoverConfigLayer(() => ({ set: {}, defaults: { side: 'left', sideOffset: 1 } }))],
})
class FileDefault {}

@Directive({
	selector: '[brnTestHelmConfig]',
	providers: [
		provideBrnPopoverConfigLayer(() => ({
			set: { side: 'right', sideOffset: 3 },
			defaults: { side: 'left', sideOffset: 1 },
		})),
	],
})
class HelmConfig {}

@Component({
	imports: [
		BrnContextMenu,
		BrnMenu,
		BrnSubmenu,
		BrnNavigationMenu,
		BrnMenubar,
		BrnMenubarMenu,
		ReadSettings,
		FileDefault,
		HelmConfig,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<div brnSubmenu brnTestRead data-testid="submenu"></div>
			<div brnSubmenu brnTestRead sideOffset="5" align="center" data-testid="submenu-input"></div>
		</div>
		<div brnContextMenu brnTestRead data-testid="context"></div>
		<div brnContextMenu brnTestRead brnTestFileDefault data-testid="context-file"></div>
		<div brnContextMenu brnTestRead brnTestHelmConfig data-testid="context-helm"></div>
		<div brnContextMenu brnTestRead brnTestHelmConfig sideOffset="5" data-testid="context-input"></div>
		<nav brnNavigationMenu brnTestRead data-testid="navigation"></nav>
		<nav brnNavigationMenu brnTestRead orientation="vertical" data-testid="navigation-vertical"></nav>
		<nav brnNavigationMenu brnTestRead brnTestFileDefault data-testid="navigation-file"></nav>
		<nav brnNavigationMenu brnTestRead brnTestHelmConfig data-testid="navigation-helm"></nav>
		<div brnMenubar>
			<div brnMenubarMenu brnTestRead data-testid="menubar"></div>
			<div brnMenubarMenu brnTestRead brnTestFileDefault data-testid="menubar-file"></div>
			<div brnMenubarMenu brnTestRead brnTestHelmConfig data-testid="menubar-helm"></div>
		</div>
		<div brnMenubar orientation="vertical">
			<div brnMenubarMenu brnTestRead data-testid="menubar-vertical"></div>
		</div>
	`,
})
class Host {}

const popoverConfig = provideBrnPopoverConfig({
	side: 'top',
	align: 'end',
	sideOffset: 10,
	alignOffset: 7,
	fallbackAxisSide: 'end',
});

@Component({
	imports: [BrnContextMenu, BrnDialog, BrnMenu, BrnSubmenu, ReadSettings, FileDefault, HelmConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnTestRead data-testid="menu">
			<div brnSubmenu brnTestRead data-testid="submenu"></div>
		</div>
		<div brnContextMenu brnTestHelmConfig alignOffset="9">
			<div brnMenu brnTestRead data-testid="menu-in-context-menu"></div>
			<div brnSubmenu brnTestRead data-testid="submenu-in-context-menu"></div>
		</div>
		<div brnMenu>
			<div brnSubmenu brnTestHelmConfig alignOffset="9">
				<div brnSubmenu brnTestRead data-testid="submenu-in-submenu"></div>
			</div>
		</div>
		<div brnDialog brnTestFileDefault>
			<div brnMenu brnTestRead data-testid="menu-in-dialog"></div>
		</div>
	`,
})
class NestedHost {}

function settingsOf(id: string): string | null {
	const element = document.querySelector(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element.getAttribute('data-settings');
}

describe('positions of menus inside another popup', () => {
	it.each([
		{ nested: 'menu-in-context-menu', alone: 'menu' },
		{ nested: 'submenu-in-context-menu', alone: 'submenu' },
		{ nested: 'submenu-in-submenu', alone: 'submenu' },
		{ nested: 'menu-in-dialog', alone: 'menu' },
	])('$nested opens like a $alone outside of it', ({ nested, alone }) => {
		for (const providers of [[], [popoverConfig]]) {
			TestBed.resetTestingModule();
			TestBed.configureTestingModule({ providers });
			const fixture = TestBed.createComponent(NestedHost);
			fixture.detectChanges();
			expect(settingsOf(nested)).toMatch(/^\S+ \S+ -?\d+ -?\d+ \S+$/);
			expect(settingsOf(nested)).toBe(settingsOf(alone));
			fixture.destroy();
		}
	});
});

describe('positions of the menus', () => {
	it.each([
		{ id: 'submenu', plain: 'inline-end start 0 0 end', configured: 'inline-end start 0 0 end' },
		{ id: 'submenu-input', plain: 'inline-end center 5 0 end', configured: 'inline-end center 5 0 end' },
		{ id: 'context', plain: 'bottom start -5 2 none', configured: 'bottom start -5 2 none' },
		{ id: 'context-file', plain: 'left start 1 2 none', configured: 'left start 1 2 none' },
		{ id: 'context-helm', plain: 'right start 3 2 none', configured: 'right start 3 2 none' },
		{ id: 'context-input', plain: 'right start 5 2 none', configured: 'right start 5 2 none' },
		{ id: 'navigation', plain: 'bottom center 0 0 none', configured: 'bottom end 10 7 end' },
		{ id: 'navigation-vertical', plain: 'right center 0 0 none', configured: 'right end 10 7 end' },
		{ id: 'navigation-file', plain: 'left center 1 0 none', configured: 'left end 10 7 end' },
		{ id: 'navigation-helm', plain: 'right center 3 0 none', configured: 'right end 3 7 end' },
		{ id: 'menubar', plain: 'bottom start 0 0 none', configured: 'bottom end 10 7 end' },
		{ id: 'menubar-vertical', plain: 'inline-end start 0 0 none', configured: 'inline-end end 10 7 end' },
		{ id: 'menubar-file', plain: 'left start 1 0 none', configured: 'left end 10 7 end' },
		{ id: 'menubar-helm', plain: 'right start 3 0 none', configured: 'right end 3 7 end' },
	])('$id: $plain, and $configured under a popover config', ({ id, plain, configured }) => {
		for (const [providers, settings] of [
			[[], plain],
			[[popoverConfig], configured],
		] as const) {
			TestBed.resetTestingModule();
			TestBed.configureTestingModule({ providers: [...providers] });
			const fixture = TestBed.createComponent(Host);
			fixture.detectChanges();
			const element = document.querySelector(`[data-testid="${id}"]`);
			expect(element?.getAttribute('data-settings')).toBe(settings);
			fixture.destroy();
		}
	});
});
