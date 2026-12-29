import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	EnvironmentInjector,
	createComponent,
	createEnvironmentInjector,
	inject,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
	BrnPopover,
	BrnPopoverImports,
	injectBrnPopover,
	provideBrnPopoverConfig,
} from '@spartan-ng/brain/popover-next';
import { BRN_SELECT_OPTIONS, provideBrnSelectConfig } from '@spartan-ng/brain/select-next';
import { HlmSelectImports, provideHlmSelectConfig } from '../index';

@Directive({
	selector: '[hlmTestRead]',
	host: { '[attr.data-settings]': '_text()' },
})
class ReadSettings {
	private readonly _settings = injectBrnPopover().settings;
	private readonly _options = inject(BRN_SELECT_OPTIONS);
	protected _text(): string {
		const { side, align, sideOffset, alignOffset } = this._settings;
		return [
			side(),
			align(),
			sideOffset(),
			alignOffset(),
			this._options.itemsMounted(),
			this._options.hiddenInputFocusable(),
		].join(' ');
	}
}

@Directive({
	selector: '[hlmTestModal]',
	host: { '[attr.data-modal]': '_modal()' },
})
class ReadModal {
	protected readonly _modal = inject(BrnPopover).activeModal;
}

@Component({
	imports: [HlmSelectImports, ReadModal],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmSelect hlmTestModal data-testid="modal"></div>
	`,
})
class ModalHost {}

@Directive({
	selector: '[hlmTestBrain]',
	providers: [
		provideBrnPopoverConfig({ side: 'left', align: 'end', sideOffset: 10, alignOffset: 9 }),
		provideBrnSelectConfig({ itemsMounted: 'always', hiddenInputFocusable: true }),
	],
})
class BrainConfig {}

@Directive({
	selector: '[hlmTestHelm]',
	providers: [
		provideHlmSelectConfig({
			side: 'top',
			sideOffset: 20,
			alignOffset: 7,
			itemsMounted: 'on-open',
			hiddenInputFocusable: false,
		}),
	],
})
class HelmConfig {}

@Directive({
	selector: '[hlmTestHelmInner]',
	providers: [provideHlmSelectConfig({ sideOffset: 21 })],
})
class HelmInnerConfig {}

@Component({
	imports: [HlmSelectImports, BrnPopoverImports, ReadSettings, BrainConfig, HelmConfig, HelmInnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmSelect hlmTestRead data-testid="default">
			<div brnPopover hlmTestRead data-testid="nested"></div>
		</div>
		<div hlmTestBrain>
			<div hlmSelect hlmTestRead data-testid="brain"></div>
			<div hlmTestHelm>
				<div hlmSelect hlmTestRead data-testid="helm"></div>
				<div hlmSelect hlmTestRead sideOffset="30" itemsMounted="always" hiddenInputFocusable data-testid="input"></div>
				<div hlmTestBrain><div hlmSelect hlmTestRead data-testid="by-layer"></div></div>
				<div hlmTestHelmInner><div hlmSelect hlmTestRead data-testid="helm-inner"></div></div>
			</div>
		</div>
	`,
})
class ConfigHost {}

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
])('HlmSelect config ($mode)', ({ detection }) => {
	it.each([
		{
			id: 'default',
			settings: 'bottom center 4 0 on-focus false',
			rule: 'puts the helm defaults over the brain defaults',
		},
		{
			id: 'nested',
			settings: 'bottom center 0 0 on-focus false',
			rule: 'does not pass its position defaults on to a nested brain popover',
		},
		{ id: 'brain', settings: 'left end 10 9 always true', rule: 'puts the brain config over the helm defaults' },
		{ id: 'helm', settings: 'top end 20 7 on-open false', rule: 'puts the helm config over the brain config' },
		{ id: 'input', settings: 'top end 30 7 always true', rule: 'puts the input over the helm config' },
		{
			id: 'by-layer',
			settings: 'top end 20 7 on-open false',
			rule: 'keeps the helm config over a nearer brain config',
		},
		{
			id: 'helm-inner',
			settings: 'top end 21 7 on-open false',
			rule: 'inherits each key that a nested helm config does not set',
		},
	])('$rule', async ({ id, settings }) => {
		TestBed.configureTestingModule({ providers: [detection] });
		const fixture = TestBed.createComponent(ConfigHost);
		await settle(fixture);
		expect(get(id).getAttribute('data-settings')).toBe(settings);
		fixture.destroy();
	});

	it.each([
		{ config: {}, modal: 'true', rule: 'is modal without a config' },
		{ config: { modal: false }, modal: 'false', rule: 'takes modal from the helm config' },
		{ config: { modal: false, sideOffset: 9 }, modal: 'false', rule: 'takes modal next to a position key' },
	])('$rule', async ({ config, modal }) => {
		TestBed.configureTestingModule({ providers: [detection, provideHlmSelectConfig(config)] });
		const fixture = TestBed.createComponent(ModalHost);
		await settle(fixture);
		expect(get('modal').getAttribute('data-modal')).toBe(modal);
		fixture.destroy();
	});

	it('inherits from the application to a route, per key', () => {
		TestBed.configureTestingModule({ providers: [detection, provideHlmSelectConfig({ sideOffset: 40 })] });
		const route = createEnvironmentInjector(
			[provideHlmSelectConfig({ side: 'left', itemsMounted: 'always' })],
			TestBed.inject(EnvironmentInjector),
		);
		const host = document.body.appendChild(document.createElement('div'));
		const component = createComponent(ConfigHost, { environmentInjector: route, hostElement: host });
		component.changeDetectorRef.detectChanges();
		expect(get('default').getAttribute('data-settings')).toBe('left center 40 0 always false');
		component.destroy();
		route.destroy();
		host.remove();
	});
});
