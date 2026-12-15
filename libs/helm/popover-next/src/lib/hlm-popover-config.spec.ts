import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports, injectBrnPopover, provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { HlmPopoverImports } from '../index';
import { provideHlmPopoverConfig } from './hlm-popover.token';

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
	providers: [provideHlmPopoverConfig({ side: 'top', sideOffset: 20 })],
})
class HelmConfig {}

@Directive({
	selector: '[hlmTestHelmInner]',
	providers: [provideHlmPopoverConfig({ sideOffset: 21 })],
})
class HelmInnerConfig {}

@Component({
	imports: [HlmPopoverImports, BrnPopoverImports, ReadSettings, BrainConfig, HelmConfig, HelmInnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmPopover hlmTestRead data-testid="default">
			<div brnPopover hlmTestRead data-testid="nested"></div>
		</div>
		<div hlmTestBrain>
			<div hlmPopover hlmTestRead data-testid="brain"></div>
			<div hlmTestHelm>
				<div hlmPopover hlmTestRead data-testid="helm"></div>
				<div hlmPopover hlmTestRead sideOffset="30" data-testid="input"></div>
				<div hlmTestBrain><div hlmPopover hlmTestRead data-testid="by-layer"></div></div>
				<div hlmTestHelmInner><div hlmPopover hlmTestRead data-testid="helm-inner"></div></div>
			</div>
		</div>
	`,
})
class ConfigHost {}

@Component({
	imports: [HlmPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmPopover defaultOpen data-testid="root">
			<button hlmPopoverTrigger data-testid="trigger">Open</button>
			<hlm-popover-content *hlmPopoverPortal data-testid="content">
				<hlm-popover-header data-testid="header">
					<h2 hlmPopoverTitle data-testid="title">Dimensions</h2>
					<p hlmPopoverDescription data-testid="description">Set the dimensions.</p>
				</hlm-popover-header>
				<button hlmPopoverClose data-testid="close">Close</button>
			</hlm-popover-content>
		</div>
	`,
})
class ClassesHost {}

const PARTS = ['root', 'trigger', 'content', 'header', 'title', 'description', 'close'] as const;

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
])('HlmPopover config ($mode)', ({ detection }) => {
	it.each([
		{ id: 'default', settings: 'bottom 4 5', rule: 'takes the helm default' },
		{ id: 'nested', settings: 'bottom 0 5', rule: 'does not pass the helm default on to a nested brain popover' },
		{ id: 'brain', settings: 'left 10 5', rule: 'puts the brain config over the helm default' },
		{ id: 'helm', settings: 'top 20 5', rule: 'puts the helm config over the brain config' },
		{ id: 'input', settings: 'top 30 5', rule: 'puts the input over the helm config' },
		{ id: 'by-layer', settings: 'top 20 5', rule: 'keeps the helm config over a nearer brain config' },
		{ id: 'helm-inner', settings: 'top 21 5', rule: 'inherits each key that a nested helm config does not set' },
	])('$rule', async ({ id, settings }) => {
		TestBed.configureTestingModule({ providers: [detection] });
		const fixture = TestBed.createComponent(ConfigHost);
		await settle(fixture);
		expect(get(id).getAttribute('data-settings')).toBe(settings);
		fixture.destroy();
	});

	it('inherits from the application to a component, per key', async () => {
		TestBed.configureTestingModule({ providers: [detection, provideHlmPopoverConfig({ side: 'right' })] });
		const fixture = TestBed.createComponent(ConfigHost);
		await settle(fixture);
		expect([get('default'), get('helm-inner')].map((element) => element.getAttribute('data-settings'))).toEqual([
			'right 4 5',
			'top 21 5',
		]);
		fixture.destroy();
	});

	it('keeps the classes of every part', async () => {
		TestBed.configureTestingModule({ providers: [detection] });
		const fixture = TestBed.createComponent(ClassesHost);
		await settle(fixture);
		expect(Object.fromEntries(PARTS.map((id) => [id, get(id).className]))).toMatchSnapshot();
		fixture.destroy();
	});
});
