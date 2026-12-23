import { ChangeDetectionStrategy, Component, Directive, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
	BRN_AUTOCOMPLETE_OPTIONS,
	injectBrnAutocompleteConfig,
	provideBrnAutocompleteConfig,
} from '@spartan-ng/brain/autocomplete-next';
import { injectBrnPopover, provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { HlmAutocompleteImports, provideHlmAutocompleteConfig } from '../index';

@Directive({ selector: '[hlmTestRead]', host: { '[attr.data-settings]': '_text()' } })
class ReadSettings {
	private readonly _settings = injectBrnPopover().settings;
	private readonly _options = inject(BRN_AUTOCOMPLETE_OPTIONS);
	private readonly _config = injectBrnAutocompleteConfig();
	protected _text(): string {
		const { side, align, sideOffset } = this._settings;
		const { skipDisabledItems, jumpKeys } = this._options;
		return [side(), align(), sideOffset(), this._config.announceEqualValue, skipDisabledItems(), jumpKeys()].join(' ');
	}
}

@Directive({
	selector: '[hlmTestBrain]',
	providers: [
		provideBrnPopoverConfig({ side: 'left', align: 'end', sideOffset: 10 }),
		provideBrnAutocompleteConfig({ announceEqualValue: false, skipDisabledItems: true }),
	],
})
class BrainConfig {}

@Directive({
	selector: '[hlmTestHelm]',
	providers: [
		provideHlmAutocompleteConfig({ side: 'top', announceEqualValue: true, skipDisabledItems: false, jumpKeys: true }),
	],
})
class HelmConfig {}

@Directive({ selector: '[hlmTestHelmInner]', providers: [provideHlmAutocompleteConfig({ sideOffset: 21 })] })
class HelmInnerConfig {}

@Component({
	imports: [HlmAutocompleteImports, ReadSettings, BrainConfig, HelmConfig, HelmInnerConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmAutocomplete hlmTestRead data-testid="default"></div>
		<div hlmTestBrain>
			<div hlmAutocomplete hlmTestRead data-testid="brain"></div>
			<div hlmTestHelm>
				<div hlmAutocomplete hlmTestRead data-testid="helm"></div>
				<div hlmAutocomplete hlmTestRead skipDisabledItems [jumpKeys]="false" data-testid="input"></div>
				<div hlmTestHelmInner><div hlmAutocomplete hlmTestRead data-testid="helm-inner"></div></div>
			</div>
		</div>
	`,
})
class ConfigHost {}

describe('HlmAutocomplete config', () => {
	it.each([
		['default', 'bottom start 6 true false false', 'puts the helm position over the brain defaults'],
		['brain', 'left end 10 false true false', 'puts the brain config over the helm defaults'],
		['helm', 'top end 10 true false true', 'puts the helm config over the brain config, per key'],
		['input', 'top end 10 true true false', 'puts the input over the helm config'],
		['helm-inner', 'top end 21 true false true', 'inherits each key that a nested helm config does not set'],
	])('%s: %s, %s', async (id, settings) => {
		const fixture = TestBed.createComponent(ConfigHost);
		fixture.detectChanges();
		await fixture.whenStable();
		expect(document.querySelector(`[data-testid="${id}"]`)?.getAttribute('data-settings')).toBe(settings);
		fixture.destroy();
	});
});
