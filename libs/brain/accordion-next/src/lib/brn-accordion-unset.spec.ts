import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnAccordionImports } from '../index';
import { settle } from './brn-accordion-testing.test';

@Component({
	imports: [BrnAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion hiddenUntilFound [keepMounted]="options()?.value">
			<div brnAccordionItem value="root">
				<button brnAccordionTrigger>Root</button>
				<div brnAccordionPanel *brnAccordionPresence>Text</div>
			</div>
		</div>
		<div brnAccordion keepMounted>
			<div brnAccordionItem value="presence">
				<button brnAccordionTrigger>Presence</button>
				<div brnAccordionPanel *brnAccordionPresence="let _; keepMounted: options()?.value" data-testid="panel">
					Text
				</div>
			</div>
		</div>
		<div brnAccordion hiddenUntilFound>
			<div brnAccordionItem value="panel">
				<button brnAccordionTrigger>Panel</button>
				<div brnAccordionPanel [hiddenUntilFound]="options()?.value" data-testid="found">Text</div>
			</div>
		</div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
}

describe('an accordion whose inputs have no value', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it.each([
		{ options: null, name: 'no options object', result: true },
		{ options: { value: null }, name: 'null', result: true },
		{ options: { value: undefined }, name: 'undefined', result: true },
		{ options: { value: false }, name: 'false', result: false },
		{ options: { value: '' }, name: 'the bare attribute', result: true },
	] as const)('takes keepMounted and hiddenUntilFound as $result for $name', async ({ options, result }) => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const fixture = TestBed.createComponent(UnsetHost);
		fixture.componentInstance.options.set(options);
		await settle(fixture);
		const warned = warn.mock.calls.some(([message]) => String(message).includes('keepMounted'));
		expect(warned).toBe(!result);
		expect(document.querySelector('[data-testid="panel"]') !== null).toBe(result);
		expect(document.querySelector('[data-testid="found"]')?.getAttribute('hidden') === 'until-found').toBe(result);
		fixture.destroy();
	});
});
