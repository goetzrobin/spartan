import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSwitchImports, provideBrnSwitchConfig } from '../index';

@Component({
	imports: [BrnSwitchImports],
	providers: [provideBrnSwitchConfig({ toggleOnEnter: true })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-switch [toggleOnEnter]="options()?.value" />
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
}

describe('a switch whose toggleOnEnter input has no value', () => {
	it.each([
		{ options: null, name: 'no options object', result: true },
		{ options: { value: null }, name: 'null', result: true },
		{ options: { value: undefined }, name: 'undefined', result: true },
		{ options: { value: false }, name: 'false', result: false },
		{ options: { value: '' }, name: 'the bare attribute', result: true },
	] as const)('lets Enter through: $result for $name', ({ options, result }) => {
		const fixture = TestBed.createComponent(UnsetHost);
		fixture.componentInstance.options.set(options);
		fixture.detectChanges();
		const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
		document.querySelector('[role="switch"]')?.dispatchEvent(enter);
		expect(!enter.defaultPrevented).toBe(result);
		fixture.destroy();
	});
});
