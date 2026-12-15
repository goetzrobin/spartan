import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports, injectBrnPopover, provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { createBrnTooltipHandle, provideBrnTooltipConfig } from '@spartan-ng/brain/tooltip-next';
import { HlmTooltipImports, provideHlmTooltipConfig } from '../index';

@Directive({
	selector: '[hlmTestRead]',
	host: { '[attr.data-settings]': '_text()' },
})
class ReadSettings {
	private readonly _settings = injectBrnPopover().settings;
	protected _text(): string {
		return [this._settings.side(), this._settings.sideOffset(), this._settings.collisionPadding()].join(' ');
	}
}

@Directive({
	selector: '[hlmTestBrain]',
	providers: [provideBrnPopoverConfig({ side: 'left', sideOffset: 10 })],
})
class BrainConfig {}

@Directive({
	selector: '[hlmTestHelm]',
	providers: [provideHlmTooltipConfig({ side: 'right', sideOffset: 20 })],
})
class HelmConfig {}

@Directive({
	selector: '[hlmTestHelmInner]',
	providers: [provideHlmTooltipConfig({ sideOffset: 21 })],
})
class HelmInnerConfig {}

@Component({
	imports: [HlmTooltipImports, BrnPopoverImports, ReadSettings, BrainConfig, HelmConfig, HelmInnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmTooltip hlmTestRead data-testid="default">
			<div brnPopover hlmTestRead data-testid="nested"></div>
		</div>
		<div hlmTestBrain>
			<div hlmTooltip hlmTestRead data-testid="brain"></div>
			<div hlmTestHelm>
				<div hlmTooltip hlmTestRead data-testid="helm"></div>
				<div hlmTooltip hlmTestRead sideOffset="30" data-testid="input"></div>
				<div hlmTestBrain><div hlmTooltip hlmTestRead data-testid="by-layer"></div></div>
				<div hlmTestHelmInner><div hlmTooltip hlmTestRead data-testid="helm-inner"></div></div>
			</div>
		</div>
	`,
})
class ConfigHost {}

@Component({
	imports: [HlmTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmTooltip>
			<button hlmTooltipTrigger data-testid="first">First</button>
			<hlm-tooltip-content *hlmTooltipPortal data-testid="first-content">First</hlm-tooltip-content>
		</div>
		<div hlmTooltip [handle]="_handle">
			<hlm-tooltip-content *hlmTooltipPortal data-testid="second-content">
				Second
				<hlm-tooltip-arrow data-testid="arrow" />
			</hlm-tooltip-content>
		</div>
		<button hlmTooltipTrigger [handle]="_handle" data-testid="second">Second</button>
		<button hlmTooltipTrigger [handle]="_handle" delay="5000" data-testid="slow">Slow</button>
	`,
})
class TriggersHost {
	protected readonly _handle = createBrnTooltipHandle();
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

function leave(id: string): void {
	get(id).dispatchEvent(new PointerEvent('pointerleave', { bubbles: true, pointerType: 'mouse' }));
}

async function opensSoon(fixture: ComponentFixture<unknown>, id: string): Promise<boolean> {
	const end = performance.now() + SOON_MS;
	while (performance.now() < end && find(id) === null) {
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => {
				resolve();
			});
		});
		fixture.detectChanges();
	}
	return find(id) !== null;
}

describe.each([
	{ mode: 'zoneless', detection: provideZonelessChangeDetection() },
	{ mode: 'zone', detection: provideZoneChangeDetection() },
])('HlmTooltip config ($mode)', ({ detection }) => {
	it.each([
		{ id: 'default', settings: 'top 4 5', rule: 'takes the helm default over the tooltip default' },
		{ id: 'nested', settings: 'bottom 0 5', rule: 'does not pass its defaults on to a nested brain popover' },
		{ id: 'brain', settings: 'left 10 5', rule: 'puts the brain popover config over both defaults' },
		{ id: 'helm', settings: 'right 20 5', rule: 'puts the helm config over the brain config' },
		{ id: 'input', settings: 'right 30 5', rule: 'puts the input over the helm config' },
		{ id: 'by-layer', settings: 'right 20 5', rule: 'keeps the helm config over a nearer brain config' },
		{ id: 'helm-inner', settings: 'right 21 5', rule: 'inherits each key that a nested helm config does not set' },
	])('$rule', async ({ id, settings }) => {
		TestBed.configureTestingModule({ providers: [detection] });
		const fixture = TestBed.createComponent(ConfigHost);
		await settle(fixture);
		expect(get(id).getAttribute('data-settings')).toBe(settings);
		fixture.destroy();
	});

	it.each([
		{ trigger: 'second', opens: true, rule: 'gives the helm delay to a detached trigger' },
		{ trigger: 'slow', opens: false, rule: 'lets the delay input win over the helm delay' },
	])('$rule', async ({ trigger, opens }) => {
		TestBed.configureTestingModule({
			providers: [detection, provideBrnTooltipConfig({ delay: 5000 }), provideHlmTooltipConfig({ delay: 10 })],
		});
		const fixture = TestBed.createComponent(TriggersHost);
		await settle(fixture);
		enter(trigger);
		expect(await opensSoon(fixture, 'second-content')).toBe(opens);
		fixture.destroy();
	});

	it('groups neighbours under one helm config, so the second one opens without its delay', async () => {
		TestBed.configureTestingModule({ providers: [detection, provideHlmTooltipConfig({ delay: 10 })] });
		const fixture = TestBed.createComponent(TriggersHost);
		await settle(fixture);
		enter('first');
		expect(await opensSoon(fixture, 'first-content')).toBe(true);
		leave('first');
		enter('slow');
		expect(await opensSoon(fixture, 'second-content')).toBe(true);
		fixture.destroy();
	});

	it('keeps the classes of every part', async () => {
		TestBed.configureTestingModule({ providers: [detection, provideBrnTooltipConfig({ delay: 0 })] });
		const fixture = TestBed.createComponent(TriggersHost);
		await settle(fixture);
		enter('second');
		expect(await opensSoon(fixture, 'second-content')).toBe(true);
		const parts = ['second', 'second-content', 'arrow'];
		expect(Object.fromEntries(parts.map((id) => [id, get(id).className]))).toMatchSnapshot();
		fixture.destroy();
	});
});
