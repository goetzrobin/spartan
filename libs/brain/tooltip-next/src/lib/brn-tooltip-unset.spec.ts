import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnTooltip, BrnTooltipTrigger, provideBrnTooltipConfig } from '../index';

@Component({
	imports: [BrnTooltip, BrnTooltipTrigger],
	providers: [provideBrnTooltipConfig({ disableHoverablePopup: true, useTextContent: true })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTooltip [disableHoverablePopup]="options()?.value">
			<button brnTooltipTrigger [useTextContent]="options()?.value">Trigger</button>
		</div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
	public readonly root = viewChild.required(BrnTooltip);
	public readonly trigger = viewChild.required(BrnTooltipTrigger);
}

describe('a tooltip whose inputs have no value', () => {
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
		expect(fixture.componentInstance.root().settings.disableHoverablePopup()).toBe(result);
		expect(fixture.componentInstance.trigger().settings.useTextContent()).toBe(result);
		fixture.destroy();
	});
});
