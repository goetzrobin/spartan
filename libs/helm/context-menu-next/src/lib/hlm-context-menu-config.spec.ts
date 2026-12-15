import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	EnvironmentInjector,
	createComponent,
	createEnvironmentInjector,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports, injectBrnPopover, provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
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

@Directive({
	selector: '[hlmTestBrain]',
	providers: [provideBrnPopoverConfig({ side: 'left', align: 'end', sideOffset: 10, alignOffset: 9 })],
})
class BrainConfig {}

@Directive({
	selector: '[hlmTestHelm]',
	providers: [provideHlmContextMenuConfig({ side: 'top', sideOffset: 20, alignOffset: 7 })],
})
class HelmConfig {}

@Directive({
	selector: '[hlmTestHelmInner]',
	providers: [provideHlmContextMenuConfig({ sideOffset: 21 })],
})
class HelmInnerConfig {}

@Component({
	imports: [HlmContextMenuImports, BrnPopoverImports, ReadSettings, BrainConfig, HelmConfig, HelmInnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmContextMenu hlmTestRead data-testid="default">
			<div hlmContextMenuSub hlmTestRead data-testid="sub"></div>
			<div brnPopover hlmTestRead data-testid="nested"></div>
		</div>
		<div hlmTestBrain>
			<div hlmContextMenu hlmTestRead data-testid="brain">
				<div hlmContextMenuSub hlmTestRead data-testid="brain-sub"></div>
			</div>
			<div hlmTestHelm>
				<div hlmContextMenu hlmTestRead data-testid="helm">
					<div hlmContextMenuSub hlmTestRead data-testid="helm-sub"></div>
				</div>
				<div hlmContextMenu hlmTestRead sideOffset="30" data-testid="input"></div>
				<div hlmTestBrain><div hlmContextMenu hlmTestRead data-testid="by-layer"></div></div>
				<div hlmTestHelmInner><div hlmContextMenu hlmTestRead data-testid="helm-inner"></div></div>
			</div>
		</div>
		<div hlmTestHelm>
			<div hlmContextMenu><div hlmContextMenuSub hlmTestRead side="left" data-testid="sub-input"></div></div>
		</div>
	`,
})
class ConfigHost {}

@Component({
	imports: [HlmContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 200px">
			<div hlmContextMenu>
				<button hlmContextMenuTrigger data-testid="trigger">Open</button>
				<hlm-context-menu-content *hlmContextMenuPortal data-testid="content">
					<button hlmContextMenuItem data-testid="item">Item</button>
					<div hlmContextMenuSub><button hlmContextMenuSubTrigger data-testid="sub-trigger">More</button></div>
				</hlm-context-menu-content>
			</div>
		</div>
	`,
})
class ClassesHost {}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
	fixture.detectChanges();
}

describe.each([
	{ mode: 'zoneless', detection: provideZonelessChangeDetection() },
	{ mode: 'zone', detection: provideZoneChangeDetection() },
])('HlmContextMenu config ($mode)', ({ detection }) => {
	it.each([
		{ id: 'default', settings: 'bottom start -5 2 none', rule: 'keeps the positions of a menu without a config' },
		{ id: 'sub', settings: 'inline-end start 0 -4 end', rule: 'keeps the positions of a submenu without a config' },
		{
			id: 'nested',
			settings: 'bottom center 0 0 none',
			rule: 'does not pass its defaults on to a nested brain popover',
		},
		{
			id: 'brain',
			settings: 'bottom start -5 2 none',
			rule: 'keeps its position under a popover config',
		},
		{ id: 'helm', settings: 'top start 20 7 none', rule: 'puts the helm config over the brain config' },
		{ id: 'input', settings: 'top start 30 7 none', rule: 'puts the input over the helm config' },
		{ id: 'by-layer', settings: 'top start 20 7 none', rule: 'keeps the helm config over a nearer brain config' },
		{
			id: 'helm-inner',
			settings: 'top start 21 7 none',
			rule: 'inherits each key that a nested helm config does not set',
		},
		{
			id: 'brain-sub',
			settings: 'inline-end start 0 -4 end',
			rule: 'keeps the position of a submenu under a popover config',
		},
		{
			id: 'helm-sub',
			settings: 'inline-end start 0 -4 end',
			rule: 'does not give the helm config of the menu to a submenu',
		},
		{ id: 'sub-input', settings: 'left start 0 -4 end', rule: 'moves a submenu with its own side input' },
	])('$rule', async ({ id, settings }) => {
		TestBed.configureTestingModule({ providers: [detection] });
		const fixture = TestBed.createComponent(ConfigHost);
		await settle(fixture);
		expect(get(id).getAttribute('data-settings')).toBe(settings);
		fixture.destroy();
	});

	it('inherits from the application to a route, per key', () => {
		TestBed.configureTestingModule({ providers: [detection, provideHlmContextMenuConfig({ sideOffset: 40 })] });
		const route = createEnvironmentInjector(
			[provideHlmContextMenuConfig({ side: 'left' })],
			TestBed.inject(EnvironmentInjector),
		);
		const host = document.body.appendChild(document.createElement('div'));
		const component = createComponent(ConfigHost, { environmentInjector: route, hostElement: host });
		component.changeDetectorRef.detectChanges();
		expect(get('default').getAttribute('data-settings')).toMatch(/^left start 40 /);
		expect(get('sub').getAttribute('data-settings')).toBe('inline-end start 0 -4 end');
		component.destroy();
		route.destroy();
		host.remove();
	});

	it('keeps the classes of every part', async () => {
		TestBed.configureTestingModule({ providers: [detection] });
		const fixture = TestBed.createComponent(ClassesHost);
		await settle(fixture);
		await userEvent.click(get('trigger'), { button: 'right' });
		await settle(fixture);
		const parts = ['trigger', 'content', 'item', 'sub-trigger'];
		expect(Object.fromEntries(parts.map((id) => [id, get(id).className]))).toMatchSnapshot();
		fixture.destroy();
	});
});
