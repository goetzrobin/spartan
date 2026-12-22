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
