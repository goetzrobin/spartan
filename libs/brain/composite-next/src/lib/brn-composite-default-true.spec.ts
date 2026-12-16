import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCompositeRoot } from '../index';

@Component({
	imports: [BrnCompositeRoot],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot [loopFocus]="options()?.value" [stopEventPropagation]="options()?.value"></div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly root = viewChild.required(BrnCompositeRoot);
}

describe('inputs of a composite root that are on by default', () => {
	describe.each([
		{ name: 'BrnCompositeRoot.loopFocus', read: (host: UnsetHost) => host.root().loopFocus() },
		{ name: 'BrnCompositeRoot.stopEventPropagation', read: (host: UnsetHost) => host.root().stopEventPropagation() },
	])('$name', ({ read }) => {
		it.each([
			{ options: null, name: 'no options object', result: true },
			{ options: { value: null }, name: 'null', result: true },
			{ options: { value: undefined }, name: 'undefined', result: true },
			{ options: { value: false }, name: 'false', result: false },
			{ options: { value: '' }, name: 'the bare attribute', result: true },
		] as const)('is $result for $name', async ({ options, result }) => {
			const fixture = TestBed.createComponent(UnsetHost);
			fixture.componentInstance.options.set(options);
			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();
			expect(read(fixture.componentInstance)).toBe(result);
			fixture.destroy();
		});
	});
});
