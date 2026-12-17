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
import { createBrnHoverCardHandle, provideBrnHoverCardConfig } from '@spartan-ng/brain/hover-card-next';
import { BrnPopoverImports, injectBrnPopover, provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { HlmPopoverImports } from '@spartan-ng/helm/popover-next';
import { HlmHoverCardImports, provideHlmHoverCardConfig } from '../index';

@Directive({
	selector: '[hlmTestRead]',
	host: { '[attr.data-settings]': '_text()' },
})
class ReadSettings {
	private readonly _settings = injectBrnPopover().settings;
	protected _text(): string {
		return [this._settings.side(), this._settings.sideOffset(), this._settings.alignOffset()].join(' ');
	}
}

@Directive({
	selector: '[hlmTestBrain]',
	providers: [provideBrnPopoverConfig({ side: 'left', sideOffset: 10 })],
})
class BrainConfig {}

@Directive({
	selector: '[hlmTestHelm]',
	providers: [provideHlmHoverCardConfig({ side: 'right', sideOffset: 20 })],
})
class HelmConfig {}

@Directive({
	selector: '[hlmTestHelmInner]',
	providers: [provideHlmHoverCardConfig({ sideOffset: 21 })],
})
class HelmInnerConfig {}

@Component({
	imports: [HlmHoverCardImports, BrnPopoverImports, ReadSettings, BrainConfig, HelmConfig, HelmInnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmHoverCard hlmTestRead data-testid="default">
			<div brnPopover hlmTestRead data-testid="nested"></div>
		</div>
		<div hlmTestBrain>
			<div hlmHoverCard hlmTestRead data-testid="brain"></div>
			<div hlmTestHelm>
				<div hlmHoverCard hlmTestRead data-testid="helm"></div>
				<div hlmHoverCard hlmTestRead sideOffset="30" data-testid="input"></div>
				<div hlmTestBrain><div hlmHoverCard hlmTestRead data-testid="by-layer"></div></div>
				<div hlmTestHelmInner><div hlmHoverCard hlmTestRead data-testid="helm-inner"></div></div>
			</div>
		</div>
	`,
})
class ConfigHost {}

@Component({
	imports: [HlmHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 200px">
			<div hlmHoverCard [handle]="_handle">
				<hlm-hover-card-content *hlmHoverCardPortal data-testid="content">Card</hlm-hover-card-content>
			</div>
			<button hlmHoverCardTrigger [handle]="_handle" data-testid="trigger">Trigger</button>
			<button hlmHoverCardTrigger [handle]="_handle" [delay]="_unset" data-testid="unset">Unset</button>
			<button hlmHoverCardTrigger [handle]="_handle" [delay]="null" data-testid="empty">Empty</button>
			<button hlmHoverCardTrigger [handle]="_handle" delay="5000" data-testid="slow">Slow</button>
		</div>
	`,
})
class TriggersHost {
	protected readonly _handle = createBrnHoverCardHandle();
	protected readonly _unset: number | undefined = undefined;
}

@Component({
	imports: [HlmHoverCardImports, HlmPopoverImports, ReadSettings],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 200px">
			<div hlmPopover hlmHoverCardTrigger hlmTestRead [handle]="_handle" data-testid="popover"></div>
		</div>
	`,
})
class PopoverTriggerHost {
	protected readonly _handle = createBrnHoverCardHandle();
}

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

const brainSlow = provideBrnHoverCardConfig({ delay: 5000 });
const brainFast = provideBrnHoverCardConfig({ delay: 10 });
const helmFast = provideHlmHoverCardConfig({ delay: 10 });
const helmSlow = provideHlmHoverCardConfig({ delay: 5000 });

describe.each([
	{ mode: 'zoneless', detection: provideZonelessChangeDetection() },
	{ mode: 'zone', detection: provideZoneChangeDetection() },
])('HlmHoverCard config ($mode)', ({ detection }) => {
	it.each([
		{ id: 'default', settings: 'bottom 4 4', rule: 'takes the helm defaults' },
		{ id: 'nested', settings: 'bottom 0 0', rule: 'does not pass its defaults on to a nested brain popover' },
		{ id: 'brain', settings: 'left 10 4', rule: 'puts the brain config over the helm defaults' },
		{ id: 'helm', settings: 'right 20 4', rule: 'puts the helm config over the brain config' },
		{ id: 'input', settings: 'right 30 4', rule: 'puts the input over the helm config' },
		{ id: 'by-layer', settings: 'right 20 4', rule: 'keeps the helm config over a nearer brain config' },
		{ id: 'helm-inner', settings: 'right 21 4', rule: 'inherits each key that a nested helm config does not set' },
	])('$rule', async ({ id, settings }) => {
		TestBed.configureTestingModule({ providers: [detection] });
		const fixture = TestBed.createComponent(ConfigHost);
		await settle(fixture);
		expect(get(id).getAttribute('data-settings')).toBe(settings);
		fixture.destroy();
	});

	it.each([
		{
			trigger: 'trigger',
			opens: true,
			providers: [brainSlow, helmFast],
			rule: 'helm delay over brain delay, detached',
		},
		{
			trigger: 'trigger',
			opens: true,
			providers: [helmFast, brainSlow],
			rule: 'helm delay over brain delay, reversed',
		},
		{ trigger: 'slow', opens: false, providers: [helmFast], rule: 'the delay input over the helm delay' },
		{ trigger: 'unset', opens: true, providers: [helmFast], rule: 'the helm delay for an undefined input' },
		{ trigger: 'empty', opens: true, providers: [helmFast], rule: 'the helm delay for a null input' },
		{
			trigger: 'unset',
			opens: false,
			providers: [brainFast, helmSlow],
			rule: 'a long helm delay for an undefined input',
		},
		{ trigger: 'empty', opens: false, providers: [brainFast, helmSlow], rule: 'a long helm delay for a null input' },
		{
			trigger: 'trigger',
			opens: true,
			providers: [provideBrnHoverCardConfig({ delay: 10 })],
			rule: 'the brain delay without a helm delay',
		},
	])('takes $rule', async ({ trigger, opens, providers }) => {
		TestBed.configureTestingModule({ providers: [detection, ...providers] });
		const fixture = TestBed.createComponent(TriggersHost);
		await settle(fixture);
		enter(trigger);
		expect(await opensSoon(fixture)).toBe(opens);
		fixture.destroy();
	});

	it('puts the helm close delay over the brain close delay', async () => {
		TestBed.configureTestingModule({
			providers: [
				detection,
				provideBrnHoverCardConfig({ closeDelay: 5000 }),
				provideHlmHoverCardConfig({ delay: 10, closeDelay: 20 }),
			],
		});
		const fixture = TestBed.createComponent(TriggersHost);
		await settle(fixture);
		enter('trigger');
		expect(await opensSoon(fixture)).toBe(true);
		leave('trigger');
		expect(await closesSoon(fixture)).toBe(true);
		fixture.destroy();
	});

	it('gives the hover card settings only to the hover card when its trigger is also a popover', async () => {
		TestBed.configureTestingModule({
			providers: [detection, provideHlmHoverCardConfig({ side: 'right', sideOffset: 20 })],
		});
		const fixture = TestBed.createComponent(PopoverTriggerHost);
		await settle(fixture);
		expect(get('popover').getAttribute('data-settings')).toBe('bottom 4 0');
		fixture.destroy();
	});

	it('inherits from the application to a route, per key', () => {
		TestBed.configureTestingModule({ providers: [detection, provideHlmHoverCardConfig({ sideOffset: 40 })] });
		const route = createEnvironmentInjector(
			[provideHlmHoverCardConfig({ side: 'left' })],
			TestBed.inject(EnvironmentInjector),
		);
		const host = document.body.appendChild(document.createElement('div'));
		const component = createComponent(ConfigHost, { environmentInjector: route, hostElement: host });
		component.changeDetectorRef.detectChanges();
		expect(get('default').getAttribute('data-settings')).toBe('left 40 4');
		component.destroy();
		route.destroy();
		host.remove();
	});

	it('keeps the classes of every part', async () => {
		TestBed.configureTestingModule({ providers: [detection, provideBrnHoverCardConfig({ delay: 0 })] });
		const fixture = TestBed.createComponent(TriggersHost);
		await settle(fixture);
		enter('trigger');
		expect(await opensSoon(fixture)).toBe(true);
		const parts = ['trigger', 'content'];
		expect(Object.fromEntries(parts.map((id) => [id, get(id).className]))).toMatchSnapshot();
		fixture.destroy();
	});
});
