import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDialog, provideBrnDialogConfig } from '../index';

@Component({
	imports: [BrnDialog],
	providers: [provideBrnDialogConfig({ modal: true, closeOnEscape: true, disablePointerDismissal: true })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnDialog
			[modal]="options()?.value"
			[closeOnEscape]="options()?.value"
			[disablePointerDismissal]="options()?.value"
		></div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly root = viewChild.required(BrnDialog);
}

describe('a dialog whose inputs have no value', () => {
	it.each([
		{ options: null, name: 'no options object', result: true },
		{ options: { value: null }, name: 'null', result: true },
		{ options: { value: undefined }, name: 'undefined', result: true },
		{ options: { value: false }, name: 'false', result: false },
		{ options: { value: '' }, name: 'the bare attribute', result: true },
	] as const)('resolves them to $result for $name', ({ options, result }) => {
		const fixture = TestBed.createComponent(UnsetHost);
		fixture.componentInstance.options.set(options);
		fixture.detectChanges();
		const { settings } = fixture.componentInstance.root();
		expect([settings.modal(), settings.closeOnEscape(), settings.disablePointerDismissal()]).toEqual([
			result,
			result,
			result,
		]);
		fixture.destroy();
	});
});
