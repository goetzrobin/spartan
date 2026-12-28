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
	viewChildren,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BRN_COMBOBOX_OPTIONS, provideBrnComboboxConfig } from '@spartan-ng/brain/combobox-next';
import { BrnPopoverImports, injectBrnPopover, provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { HlmComboboxImports, provideHlmComboboxConfig } from '../index';

@Directive({
	selector: '[hlmTestRead]',
	host: { '[attr.data-settings]': '_text()' },
})
class ReadSettings {
	private readonly _settings = injectBrnPopover().settings;
	private readonly _options = inject(BRN_COMBOBOX_OPTIONS);
	protected _text(): string {
		const { side, align, sideOffset, alignOffset } = this._settings;
		return [
			side(),
			align(),
			sideOffset(),
			alignOffset(),
			this._options.loopFocus(),
			this._options.keepHighlight(),
			this._options.skipDisabledItems(),
			this._options.jumpKeys(),
		].join(' ');
	}
}

@Directive({
	selector: '[hlmTestBrain]',
	providers: [
		provideBrnPopoverConfig({ side: 'left', align: 'end', sideOffset: 10, alignOffset: 9 }),
		provideBrnComboboxConfig({ loopFocus: false, keepHighlight: true, skipDisabledItems: true, jumpKeys: true }),
	],
})
class BrainConfig {}

@Directive({
	selector: '[hlmTestHelm]',
	providers: [
		provideHlmComboboxConfig({
			side: 'top',
			sideOffset: 20,
			alignOffset: 7,
			loopFocus: true,
			keepHighlight: false,
			skipDisabledItems: false,
			jumpKeys: false,
		}),
	],
})
class HelmConfig {}

@Directive({
	selector: '[hlmTestHelmInner]',
	providers: [provideHlmComboboxConfig({ sideOffset: 21 })],
})
class HelmInnerConfig {}

@Component({
	imports: [HlmComboboxImports, BrnPopoverImports, ReadSettings, BrainConfig, HelmConfig, HelmInnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmCombobox hlmTestRead data-testid="default">
			<div brnPopover hlmTestRead data-testid="nested"></div>
		</div>
		<div hlmTestBrain>
			<div hlmCombobox hlmTestRead data-testid="brain"></div>
			<div hlmTestHelm>
				<div hlmCombobox hlmTestRead data-testid="helm"></div>
				<div
					hlmCombobox
					hlmTestRead
					sideOffset="30"
					[loopFocus]="false"
					[keepHighlight]="true"
					[skipDisabledItems]="true"
					[jumpKeys]="true"
					data-testid="input"
				></div>
				<div hlmTestBrain><div hlmCombobox hlmTestRead data-testid="by-layer"></div></div>
				<div hlmTestHelmInner><div hlmCombobox hlmTestRead data-testid="helm-inner"></div></div>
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

const byLength = (): boolean => true;
const sameValue = (): boolean => true;

@Directive({
	selector: '[hlmTestFunctions]',
	providers: [provideHlmComboboxConfig({ filter: byLength, isItemEqualToValue: sameValue })],
})
class FunctionConfig {}

@Directive({ selector: '[hlmTestNoFilter]', providers: [provideHlmComboboxConfig({ filter: null })] })
class NoFilterConfig {}

@Directive({ selector: '[hlmTestOptions]' })
class ReadOptions {
	public readonly options = inject(BRN_COMBOBOX_OPTIONS);
}

@Component({
	imports: [HlmComboboxImports, FunctionConfig, NoFilterConfig, ReadOptions],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmTestFunctions>
			<div hlmCombobox hlmTestOptions></div>
			<div hlmTestNoFilter><div hlmCombobox hlmTestOptions></div></div>
		</div>
	`,
})
class FunctionHost {
	public readonly read = viewChildren(ReadOptions);
}

describe('HlmCombobox config of the functions', () => {
	it('passes filter, a null filter and isItemEqualToValue on to the root', () => {
		const fixture = TestBed.createComponent(FunctionHost);
		fixture.detectChanges();
		const [functions, noFilter] = fixture.componentInstance.read().map(({ options }) => options);
		expect(functions?.matching().kind).toBe('value');
		expect(functions?.isItemEqualToValue()).toBe(sameValue);
		expect(noFilter?.matching()).toEqual({ kind: 'off' });
		expect(noFilter?.isItemEqualToValue()).toBe(sameValue);
		fixture.destroy();
	});
});

describe.each([
	{ mode: 'zoneless', detection: provideZonelessChangeDetection() },
	{ mode: 'zone', detection: provideZoneChangeDetection() },
])('HlmCombobox config ($mode)', ({ detection }) => {
	it.each([
		{
			id: 'default',
			settings: 'bottom start 6 0 true false false false',
			rule: 'puts the helm defaults over the brain defaults',
		},
		{
			id: 'nested',
			settings: 'bottom center 0 0 true false false false',
			rule: 'does not pass its position defaults on to a nested brain popover',
		},
		{
			id: 'brain',
			settings: 'left end 10 9 false true true true',
			rule: 'puts the brain config over the helm defaults',
		},
		{ id: 'helm', settings: 'top end 20 7 true false false false', rule: 'puts the helm config over the brain config' },
		{ id: 'input', settings: 'top end 30 7 false true true true', rule: 'puts the input over the helm config' },
		{
			id: 'by-layer',
			settings: 'top end 20 7 true false false false',
			rule: 'keeps the helm config over a nearer brain config',
		},
		{
			id: 'helm-inner',
			settings: 'top end 21 7 true false false false',
			rule: 'inherits each key that a nested helm config does not set',
		},
	])('$rule', async ({ id, settings }) => {
		TestBed.configureTestingModule({ providers: [detection] });
		const fixture = TestBed.createComponent(ConfigHost);
		await settle(fixture);
		expect(get(id).getAttribute('data-settings')).toBe(settings);
		fixture.destroy();
	});

	it('inherits from the application to a route, per key', () => {
		TestBed.configureTestingModule({ providers: [detection, provideHlmComboboxConfig({ sideOffset: 40 })] });
		const route = createEnvironmentInjector(
			[provideHlmComboboxConfig({ side: 'left', loopFocus: false, skipDisabledItems: true, jumpKeys: true })],
			TestBed.inject(EnvironmentInjector),
		);
		const host = document.body.appendChild(document.createElement('div'));
		const component = createComponent(ConfigHost, { environmentInjector: route, hostElement: host });
		component.changeDetectorRef.detectChanges();
		expect(get('default').getAttribute('data-settings')).toBe('left start 40 0 false false true true');
		component.destroy();
		route.destroy();
		host.remove();
	});
});
