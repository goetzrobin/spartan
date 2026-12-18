import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSwitchImports, BrnSwitchRoot, provideBrnSwitchConfig } from '../index';

@Directive({ selector: '[brnTestOuter]', providers: [provideBrnSwitchConfig({ toggleOnEnter: false })] })
class OuterConfig {}

@Directive({ selector: '[brnTestUnset]', providers: [provideBrnSwitchConfig({ toggleOnEnter: undefined })] })
class UnsetConfig {}

@Component({
	imports: [BrnSwitchImports, OuterConfig, UnsetConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="default"><brn-switch /></div>
		<div brnTestOuter>
			<div data-testid="outer"><brn-switch /></div>
			<div brnTestUnset data-testid="inner"><brn-switch /></div>
			<div data-testid="input"><brn-switch toggleOnEnter /></div>
		</div>
	`,
})
class ConfigHost {}

describe('provideBrnSwitchConfig', () => {
	it.each([
		{ id: 'default', toggles: true, rule: 'the default without a config' },
		{ id: 'outer', toggles: false, rule: 'the config' },
		{ id: 'inner', toggles: false, rule: 'the outer config for a key that the inner one does not set' },
		{ id: 'input', toggles: true, rule: 'the input over the config' },
	])('takes toggleOnEnter from $rule', ({ id, toggles }) => {
		const fixture = TestBed.createComponent(ConfigHost);
		fixture.detectChanges();
		const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
		document.querySelector(`[data-testid="${id}"] [role="switch"]`)?.dispatchEvent(enter);
		expect(!enter.defaultPrevented).toBe(toggles);
		const root = fixture.debugElement
			.query((node) => node.nativeElement.getAttribute?.('data-testid') === id)
			.query((node) => node.providerTokens.includes(BrnSwitchRoot));
		expect(root.injector.get(BrnSwitchRoot).settings.toggleOnEnter()).toBe(toggles);
		fixture.destroy();
	});
});
