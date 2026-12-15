import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnToggleGroup, BrnToggleGroupImports, provideBrnToggleGroupConfig } from '../index';

@Component({
	imports: [BrnToggleGroupImports],
	providers: [provideBrnToggleGroupConfig({ multiple: true, nullable: true, loopFocus: true })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToggleGroup [multiple]="options()?.value" [loopFocus]="options()?.value" data-testid="group"></div>
		<div brnToggleGroup [nullable]="options()?.value" [defaultValue]="['a']">
			<button brnToggle value="a" data-testid="toggle">A</button>
		</div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly group = viewChild.required(BrnToggleGroup);
}

describe('a toggle group whose inputs have no value', () => {
	it.each([
		{ options: null, name: 'no options object', result: true },
		{ options: { value: null }, name: 'null', result: true },
		{ options: { value: undefined }, name: 'undefined', result: true },
		{ options: { value: false }, name: 'false', result: false },
		{ options: { value: '' }, name: 'the bare attribute', result: true },
	] as const)('is multiple, loops and can be empty: $result for $name', ({ options, result }) => {
		const fixture = TestBed.createComponent(UnsetHost);
		fixture.componentInstance.options.set(options);
		fixture.detectChanges();
		expect(document.querySelector('[data-testid="group"]')?.hasAttribute('data-multiple')).toBe(result);
		expect(fixture.componentInstance.group().settings.loopFocus()).toBe(result);
		const toggle = document.querySelector<HTMLElement>('[data-testid="toggle"]');
		expect(toggle?.getAttribute('aria-pressed')).toBe('true');
		toggle?.click();
		fixture.detectChanges();
		expect(toggle?.getAttribute('aria-pressed')).toBe(String(!result));
		fixture.destroy();
	});
});
