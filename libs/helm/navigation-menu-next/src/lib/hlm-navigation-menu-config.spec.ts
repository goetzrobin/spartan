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
import { provideBrnNavigationMenuConfig } from '@spartan-ng/brain/navigation-menu-next';
import { BrnPopoverImports, injectBrnPopover, provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { HlmNavigationMenuImports, provideHlmNavigationMenuConfig } from '../index';

@Directive({
	selector: '[hlmTestRead]',
	host: { '[attr.data-settings]': '_text()' },
})
class ReadSettings {
	private readonly _settings = injectBrnPopover().settings;
	protected _text(): string {
		return [this._settings.side(), this._settings.align(), this._settings.sideOffset()].join(' ');
	}
}

@Directive({
	selector: '[hlmTestBrain]',
	providers: [provideBrnPopoverConfig({ side: 'left', align: 'end', sideOffset: 10 })],
})
class BrainConfig {}

@Directive({
	selector: '[hlmTestHelm]',
	providers: [provideHlmNavigationMenuConfig({ side: 'top', sideOffset: 20 })],
})
class HelmConfig {}

@Directive({
	selector: '[hlmTestHelmInner]',
	providers: [provideHlmNavigationMenuConfig({ sideOffset: 21 })],
})
class HelmInnerConfig {}

@Component({
	imports: [HlmNavigationMenuImports, BrnPopoverImports, ReadSettings, BrainConfig, HelmConfig, HelmInnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav hlmNavigationMenu hlmTestRead data-testid="default">
			<div brnPopover hlmTestRead data-testid="nested"></div>
		</nav>
		<nav hlmNavigationMenu hlmTestRead orientation="vertical" data-testid="vertical"></nav>
		<div hlmTestBrain>
			<nav hlmNavigationMenu hlmTestRead data-testid="brain"></nav>
			<div hlmTestHelm>
				<nav hlmNavigationMenu hlmTestRead data-testid="helm"></nav>
				<nav hlmNavigationMenu hlmTestRead sideOffset="30" side="left" data-testid="input"></nav>
				<div hlmTestBrain><nav hlmNavigationMenu hlmTestRead data-testid="by-layer"></nav></div>
				<div hlmTestHelmInner><nav hlmNavigationMenu hlmTestRead data-testid="helm-inner"></nav></div>
			</div>
		</div>
	`,
})
class ConfigHost {}

@Component({
	imports: [HlmNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 200px">
			<nav hlmNavigationMenu data-testid="root">
				<ul hlmNavigationMenuList data-testid="list">
					<li hlmNavigationMenuItem data-testid="item">
						<button hlmNavigationMenuTrigger data-testid="trigger">Trigger</button>
						<hlm-navigation-menu-content>
							<a hlmNavigationMenuLink href="#a" data-testid="content">Link</a>
						</hlm-navigation-menu-content>
					</li>
				</ul>
				<hlm-navigation-menu-popup *hlmNavigationMenuPortal data-testid="popup" />
			</nav>
		</div>
	`,
})
class MenuHost {}

@Component({
	imports: [HlmNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 200px">
			<nav hlmNavigationMenu [delay]="_delay" [orientation]="_orientation" data-testid="root">
				<ul hlmNavigationMenuList data-testid="list">
					<li hlmNavigationMenuItem data-testid="item">
						<button hlmNavigationMenuTrigger data-testid="trigger">Trigger</button>
						<hlm-navigation-menu-content>
							<a hlmNavigationMenuLink href="#a" data-testid="content">Link</a>
						</hlm-navigation-menu-content>
					</li>
				</ul>
				<hlm-navigation-menu-popup *hlmNavigationMenuPortal data-testid="popup" />
			</nav>
		</div>
	`,
})
class UnsetInputsHost {
	protected readonly _delay: number | undefined = undefined;
	protected readonly _orientation: 'vertical' | undefined = undefined;
}

@Component({
	imports: [HlmNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 200px">
			<nav hlmNavigationMenu delay="5000" orientation="horizontal" data-testid="root">
				<ul hlmNavigationMenuList data-testid="list">
					<li hlmNavigationMenuItem data-testid="item">
						<button hlmNavigationMenuTrigger data-testid="trigger">Trigger</button>
						<hlm-navigation-menu-content>
							<a hlmNavigationMenuLink href="#a" data-testid="content">Link</a>
						</hlm-navigation-menu-content>
					</li>
				</ul>
				<hlm-navigation-menu-popup *hlmNavigationMenuPortal data-testid="popup" />
			</nav>
		</div>
	`,
})
class SetInputsHost {}

const SOON_MS = 250;

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
	fixture.detectChanges();
}

function enter(id: string): void {
	const init = { bubbles: true, pointerType: 'mouse' };
	get(id).dispatchEvent(new PointerEvent('pointerenter', init));
	get(id).dispatchEvent(new PointerEvent('pointermove', init));
}

async function opensSoon(fixture: ComponentFixture<unknown>): Promise<boolean> {
	const end = performance.now() + SOON_MS;
	while (performance.now() < end && find('content') === null) {
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => {
				resolve();
			});
		});
		fixture.detectChanges();
	}
	return find('content') !== null;
}

function leave(id: string): void {
	get(id).dispatchEvent(new PointerEvent('pointerleave', { bubbles: true, pointerType: 'mouse' }));
}

async function closesSoon(fixture: ComponentFixture<unknown>): Promise<boolean> {
	const end = performance.now() + SOON_MS;
	while (performance.now() < end && find('content') !== null) {
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => {
				resolve();
			});
		});
		fixture.detectChanges();
	}
	return find('content') === null;
}

const brainSlow = provideBrnNavigationMenuConfig({ delay: 5000 });
const brainFast = provideBrnNavigationMenuConfig({ delay: 10 });
const helmFast = provideHlmNavigationMenuConfig({ delay: 10 });
const helmSlow = provideHlmNavigationMenuConfig({ delay: 5000 });

describe.each([
	{ mode: 'zoneless', detection: provideZonelessChangeDetection() },
	{ mode: 'zone', detection: provideZoneChangeDetection() },
])('HlmNavigationMenu config ($mode)', ({ detection }) => {
	it.each([
		{ id: 'default', settings: 'bottom start 6', rule: 'takes the helm defaults' },
		{ id: 'nested', settings: 'bottom center 0', rule: 'does not pass its defaults on to a nested brain popover' },
		{ id: 'vertical', settings: 'right start 6', rule: 'opens beside a vertical menu' },
		{ id: 'brain', settings: 'bottom end 10', rule: 'puts the brain config over the helm defaults, not the side' },
		{ id: 'helm', settings: 'top end 20', rule: 'puts the helm config over the side of the orientation' },
		{ id: 'input', settings: 'left end 30', rule: 'puts the input over the helm config' },
		{ id: 'by-layer', settings: 'top end 20', rule: 'keeps the helm config over a nearer brain config' },
		{ id: 'helm-inner', settings: 'top end 21', rule: 'inherits each key that a nested helm config does not set' },
	])('$rule', async ({ id, settings }) => {
		TestBed.configureTestingModule({ providers: [detection] });
		const fixture = TestBed.createComponent(ConfigHost);
		await settle(fixture);
		expect(get(id).getAttribute('data-settings')).toBe(settings);
		fixture.destroy();
	});

	it.each([
		{ host: MenuHost, opens: true, providers: [brainSlow, helmFast], rule: 'helm delay over brain delay' },
		{ host: MenuHost, opens: true, providers: [helmFast, brainSlow], rule: 'helm delay over brain delay, reversed' },
		{ host: SetInputsHost, opens: false, providers: [helmFast], rule: 'the delay input over the helm delay' },
		{ host: UnsetInputsHost, opens: true, providers: [brainSlow, helmFast], rule: 'the helm delay without an input' },
		{
			host: UnsetInputsHost,
			opens: false,
			providers: [brainFast, helmSlow],
			rule: 'a long helm delay without an input',
		},
		{ host: MenuHost, opens: false, providers: [brainSlow], rule: 'the brain delay without a helm delay' },
	])('takes $rule', async ({ host, opens, providers }) => {
		TestBed.configureTestingModule({ providers: [detection, ...providers] });
		const fixture = TestBed.createComponent<unknown>(host);
		await settle(fixture);
		enter('trigger');
		expect(await opensSoon(fixture)).toBe(opens);
		fixture.destroy();
	});

	it.each([
		{ host: MenuHost, orientation: 'vertical', rule: 'the helm orientation' },
		{ host: UnsetInputsHost, orientation: 'vertical', rule: 'the helm orientation for an undefined input' },
		{ host: SetInputsHost, orientation: 'horizontal', rule: 'the orientation input over the helm orientation' },
	])('takes $rule', async ({ host, orientation }) => {
		TestBed.configureTestingModule({
			providers: [
				detection,
				provideBrnNavigationMenuConfig({ orientation: 'horizontal' }),
				provideHlmNavigationMenuConfig({ orientation: 'vertical' }),
			],
		});
		const fixture = TestBed.createComponent<unknown>(host);
		await settle(fixture);
		expect(get('root').getAttribute('data-orientation')).toBe(orientation);
		fixture.destroy();
	});

	it('puts the helm close delay over the brain close delay', async () => {
		TestBed.configureTestingModule({
			providers: [
				detection,
				provideBrnNavigationMenuConfig({ closeDelay: 5000 }),
				provideHlmNavigationMenuConfig({ delay: 10, closeDelay: 20 }),
			],
		});
		const fixture = TestBed.createComponent(MenuHost);
		await settle(fixture);
		enter('trigger');
		expect(await opensSoon(fixture)).toBe(true);
		leave('trigger');
		expect(await closesSoon(fixture)).toBe(true);
		fixture.destroy();
	});

	it('inherits from the application to a route, per key', () => {
		TestBed.configureTestingModule({ providers: [detection, provideHlmNavigationMenuConfig({ sideOffset: 40 })] });
		const route = createEnvironmentInjector(
			[provideHlmNavigationMenuConfig({ side: 'left' })],
			TestBed.inject(EnvironmentInjector),
		);
		const host = document.body.appendChild(document.createElement('div'));
		const component = createComponent(ConfigHost, { environmentInjector: route, hostElement: host });
		component.changeDetectorRef.detectChanges();
		expect(get('default').getAttribute('data-settings')).toBe('left start 40');
		component.destroy();
		route.destroy();
		host.remove();
	});

	it('keeps the classes of every part', async () => {
		TestBed.configureTestingModule({ providers: [detection, provideBrnNavigationMenuConfig({ delay: 0 })] });
		const fixture = TestBed.createComponent(MenuHost);
		await settle(fixture);
		enter('trigger');
		expect(await opensSoon(fixture)).toBe(true);
		const parts = ['root', 'list', 'item', 'trigger', 'popup', 'content'];
		expect(Object.fromEntries(parts.map((id) => [id, get(id).className]))).toMatchSnapshot();
		fixture.destroy();
	});
});
