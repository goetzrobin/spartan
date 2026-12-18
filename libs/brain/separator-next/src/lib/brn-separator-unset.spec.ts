import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSeparator, provideBrnSeparatorConfig } from '../index';

@Component({
	imports: [BrnSeparator],
	providers: [provideBrnSeparatorConfig({ decorative: true })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSeparator [decorative]="options()?.value" data-testid="separator"></div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
}

describe('a separator whose decorative input has no value', () => {
	it.each([
		{ options: null, name: 'no options object', result: 'none' },
		{ options: { value: null }, name: 'null', result: 'none' },
		{ options: { value: undefined }, name: 'undefined', result: 'none' },
		{ options: { value: false }, name: 'false', result: 'separator' },
		{ options: { value: '' }, name: 'the bare attribute', result: 'none' },
	] as const)('has the role $result for $name', ({ options, result }) => {
		const fixture = TestBed.createComponent(UnsetHost);
		fixture.componentInstance.options.set(options);
		fixture.detectChanges();
		expect(document.querySelector('[data-testid="separator"]')?.getAttribute('role')).toBe(result);
		fixture.destroy();
	});
});
