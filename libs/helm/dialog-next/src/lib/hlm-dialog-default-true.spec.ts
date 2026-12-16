import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmDialogContent, HlmDialogImports } from '../index';

@Component({
	imports: [HlmDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmDialog defaultOpen>
			<hlm-dialog-content *hlmDialogPortal [showCloseButton]="options()?.value">Text</hlm-dialog-content>
		</div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly content = viewChild.required(HlmDialogContent);
}

describe('inputs of the content of a dialog that are on by default', () => {
	describe.each([
		{ name: 'HlmDialogContent.showCloseButton', read: (host: UnsetHost) => host.content().showCloseButton() },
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
