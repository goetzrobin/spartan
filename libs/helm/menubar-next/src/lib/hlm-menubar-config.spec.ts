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
import { HlmMenubarImports, provideHlmMenubarConfig } from '../index';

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
	providers: [provideHlmMenubarConfig({ side: 'top', sideOffset: 20, alignOffset: 7 })],
})
class HelmConfig {}

@Directive({
	selector: '[hlmTestHelmInner]',
	providers: [provideHlmMenubarConfig({ sideOffset: 21 })],
})
class HelmInnerConfig {}

@Component({
	imports: [HlmMenubarImports, BrnPopoverImports, ReadSettings, BrainConfig, HelmConfig, HelmInnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmMenubar>
			<div hlmMenubarMenu hlmTestRead data-testid="default">
				<div hlmMenubarSub hlmTestRead data-testid="sub"></div>
				<div brnPopover hlmTestRead data-testid="nested"></div>
			</div>
		</div>
		<div hlmMenubar orientation="vertical"><div hlmMenubarMenu hlmTestRead data-testid="vertical"></div></div>
		<div hlmTestBrain>
			<div hlmMenubar>
				<div hlmMenubarMenu hlmTestRead data-testid="brain">
					<div hlmMenubarSub hlmTestRead data-testid="brain-sub"></div>
				</div>
			</div>
			<div hlmTestHelm>
				<div hlmMenubar>
					<div hlmMenubarMenu hlmTestRead data-testid="helm">
						<div hlmMenubarSub hlmTestRead data-testid="helm-sub"></div>
					</div>
				</div>
				<div hlmMenubar><div hlmMenubarMenu hlmTestRead sideOffset="30" data-testid="input"></div></div>
				<div hlmTestBrain>
					<div hlmMenubar><div hlmMenubarMenu hlmTestRead data-testid="by-layer"></div></div>
				</div>
				<div hlmTestHelmInner>
					<div hlmMenubar><div hlmMenubarMenu hlmTestRead data-testid="helm-inner"></div></div>
				</div>
			</div>
		</div>
		<div hlmTestHelm>
			<div hlmMenubar>
				<div hlmMenubarMenu><div hlmMenubarSub hlmTestRead side="left" data-testid="sub-input"></div></div>
			</div>
		</div>
	`,
})
class ConfigHost {}

@Component({
	imports: [HlmMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 200px">
			<div hlmMenubar data-testid="bar">
				<div hlmMenubarMenu>
					<button hlmMenubarTrigger data-testid="trigger">Open</button>
					<hlm-menubar-content *hlmMenubarPortal data-testid="content">
						<button hlmMenubarItem data-testid="item">Item</button>
						<div hlmMenubarSub><button hlmMenubarSubTrigger data-testid="sub-trigger">More</button></div>
					</hlm-menubar-content>
				</div>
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
])('HlmMenubar config ($mode)', ({ detection }) => {
	it.each([
		{ id: 'default', settings: 'bottom start 8 -4 none', rule: 'keeps the positions of a menu without a config' },
		{ id: 'sub', settings: 'inline-end start 0 -4 end', rule: 'keeps the positions of a submenu without a config' },
		{
			id: 'nested',
			settings: 'bottom center 0 0 none',
			rule: 'does not pass its defaults on to a nested brain popover',
		},
		{ id: 'vertical', settings: 'inline-end start 8 -4 none', rule: 'opens beside a vertical menubar' },
		{
			id: 'brain',
			settings: 'bottom end 10 9 none',
			rule: 'puts the brain config over the helm defaults, not over the side',
		},
		{ id: 'helm', settings: 'top end 20 7 none', rule: 'puts the helm config over the brain config' },
		{ id: 'input', settings: 'top end 30 7 none', rule: 'puts the input over the helm config' },
		{ id: 'by-layer', settings: 'top end 20 7 none', rule: 'keeps the helm config over a nearer brain config' },
		{
			id: 'helm-inner',
			settings: 'top end 21 7 none',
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
		TestBed.configureTestingModule({ providers: [detection, provideHlmMenubarConfig({ sideOffset: 40 })] });
		const route = createEnvironmentInjector(
			[provideHlmMenubarConfig({ side: 'left' })],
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
		await userEvent.click(get('trigger'));
		await settle(fixture);
		const parts = ['trigger', 'content', 'item', 'sub-trigger', 'bar'];
		expect(Object.fromEntries(parts.map((id) => [id, get(id).className]))).toMatchSnapshot();
		fixture.destroy();
	});
});
