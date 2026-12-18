import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports, provideBrnPopoverConfig } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	providers: [provideBrnPopoverConfig({ trackPosition: true })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [open]="options()?.value" defaultOpen [trackPosition]="options()?.value">
			<div brnPopoverPopup *brnPopoverPortal>Text</div>
		</div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly root = viewChild.required(BrnPopover);
}

describe.each(brnChangeDetectionModes)('a popover whose inputs have no value (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it.each([
		{ options: null, name: 'no options object', result: true },
		{ options: { value: null }, name: 'null', result: true },
		{ options: { value: undefined }, name: 'undefined', result: true },
		{ options: { value: false }, name: 'false', result: false },
		{ options: { value: '' }, name: 'the bare attribute', result: true },
	] as const)('is open and tracks its position: $result for $name', async ({ options, result }) => {
		const fixture = TestBed.createComponent(UnsetHost);
		fixture.componentInstance.options.set(options);
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();
		expect(fixture.componentInstance.root().isOpen()).toBe(result);
		expect(fixture.componentInstance.root().api.settings.trackPosition()).toBe(result);
		fixture.destroy();
	});
});
