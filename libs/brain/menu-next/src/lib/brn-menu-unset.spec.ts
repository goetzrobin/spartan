import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="options()?.value">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuCheckboxItem [checked]="options()?.value" defaultChecked data-testid="checkbox">Checkbox</div>
				<div brnMenuItem [closeOnClick]="options()?.value" data-testid="item">Item</div>
			</div>
		</div>
	`,
})
class UnsetHost {
	public readonly options = signal<{ readonly value: boolean | '' | null | undefined } | null>(null);
}

describe('menu items whose inputs have no value', () => {
	it.each([
		{ options: null, name: 'no options object', result: true },
		{ options: { value: null }, name: 'null', result: true },
		{ options: { value: undefined }, name: 'undefined', result: true },
		{ options: { value: false }, name: 'false', result: false },
		{ options: { value: '' }, name: 'the bare attribute', result: true },
	] as const)('are checked and close the menu: $result for $name', async ({ options, result }) => {
		const fixture = TestBed.createComponent(UnsetHost);
		fixture.componentInstance.options.set(options);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(get('checkbox').getAttribute('aria-checked')).toBe(String(result));
		await userEvent.click(get('item'));
		await settle(fixture);
		expect(find('menu') === null).toBe(result);
		fixture.destroy();
	});
});
