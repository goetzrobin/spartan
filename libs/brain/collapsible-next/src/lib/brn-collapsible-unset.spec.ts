import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCollapsible } from '../index';

@Component({
	imports: [BrnCollapsible],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCollapsible [open]="options()?.value" defaultOpen></div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly root = viewChild.required(BrnCollapsible);
}

describe('a collapsible whose open input has no value', () => {
	it.each([
		{ options: null, name: 'no options object', result: true },
		{ options: { value: null }, name: 'null', result: true },
		{ options: { value: undefined }, name: 'undefined', result: true },
		{ options: { value: false }, name: 'false', result: false },
		{ options: { value: '' }, name: 'the bare attribute', result: true },
	] as const)('is open: $result for $name', ({ options, result }) => {
		const fixture = TestBed.createComponent(UnsetHost);
		fixture.componentInstance.options.set(options);
		fixture.detectChanges();
		expect(fixture.componentInstance.root().isOpen()).toBe(result);
		fixture.destroy();
	});
});
