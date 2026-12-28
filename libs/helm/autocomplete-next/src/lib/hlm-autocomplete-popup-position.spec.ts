import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { injectBrnPopover, provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { HlmAutocompleteImports, provideHlmAutocompleteConfig } from '../index';

@Directive({ selector: '[hlmTestRead]', host: { '[attr.data-settings]': '_text()' } })
class ReadSettings {
	private readonly _settings = injectBrnPopover().settings;

	protected _text(): string {
		return [this._settings.align(), this._settings.sideOffset()].join(' ');
	}
}

@Directive({ selector: '[hlmTestBrain]', providers: [provideBrnPopoverConfig({ sideOffset: 10 })] })
class BrainConfig {}

@Directive({ selector: '[hlmTestHelm]', providers: [provideHlmAutocompleteConfig({ sideOffset: 20 })] })
class HelmConfig {}

@Component({
	imports: [HlmAutocompleteImports, ReadSettings, BrainConfig, HelmConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmAutocomplete hlmTestRead data-testid="default"></div>
		<div hlmTestBrain>
			<div hlmAutocomplete hlmTestRead data-testid="brain"></div>
			<div hlmTestHelm>
				<div hlmAutocomplete hlmTestRead data-testid="helm"></div>
				<div hlmAutocomplete hlmTestRead align="end" sideOffset="30" data-testid="input"></div>
			</div>
		</div>
	`,
})
class PositionHost {}

describe('where the popup of the helm autocomplete stands', () => {
	it.each([
		{ id: 'default', settings: 'start 6', rule: 'leaves 6 px, as 1.x, combobox and shadcn do' },
		{ id: 'brain', settings: 'start 10', rule: 'puts the popover config over the default' },
		{ id: 'helm', settings: 'start 20', rule: 'puts the helm config over the popover config' },
		{ id: 'input', settings: 'end 30', rule: 'puts the inputs over both' },
	])('$rule', async ({ id, settings }) => {
		const fixture = TestBed.createComponent(PositionHost);
		await fixture.whenStable();
		const root = (fixture.nativeElement as HTMLElement).querySelector(`[data-testid="${id}"]`);
		expect(root?.getAttribute('data-settings')).toBe(settings);
	});
});
