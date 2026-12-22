import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox id="fruit">
			@if (!inside()) {
				<input brnComboboxInput />
			}
			<button brnComboboxTrigger data-testid="trigger">open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				@if (inside()) {
					<input brnComboboxInput />
				}
				<div brnComboboxList><div brnComboboxItem value="a">a</div></div>
			</div>
		</div>
	`,
})
class MovedInputHost {
	public readonly inside = signal(false);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox id="fruit">
			<button brnComboboxTrigger data-testid="one">open</button>
			<button brnComboboxTrigger data-testid="two">open too</button>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList><div brnComboboxItem value="a">a</div></div>
			</div>
		</div>
	`,
})
class TwoTriggersHost {}

it.each(['one', 'two'])(
	'trigger %s of two without an id opens and closes the popup and leaves the id to the input',
	async (id) => {
		const fixture = TestBed.createComponent(TwoTriggersHost);
		await settle(fixture);
		expect(get('input').id).toBe('fruit');
		expect(get(id).id).toBe('fruit-trigger');

		await userEvent.click(get(id));
		await until(fixture, () => expect(get(id).getAttribute('aria-expanded')).toBe('true'));
		await settle(fixture);
		await userEvent.click(get(id));
		await until(fixture, () => expect(get(id).getAttribute('aria-expanded')).toBe('false'));
		await settle(fixture);
		expect(get(id).getAttribute('aria-expanded')).toBe('false');
	},
);

it('an open combobox stays with its trigger when the input moves into the popup and renames it', async () => {
	const fixture = TestBed.createComponent(MovedInputHost);
	await settle(fixture);
	expect(get('trigger').id).toBe('fruit-trigger');
	await userEvent.click(get('trigger'));
	await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('true'));

	fixture.componentInstance.inside.set(true);
	await settle(fixture);
	await settle(fixture);
	expect(get('trigger').id).toBe('fruit');
	expect(document.querySelector('[data-anchor-hidden]')).toBeNull();

	await userEvent.click(get('trigger'));
	await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('false'));
});
