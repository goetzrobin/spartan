import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [open]="open()" (openChange)="openChanges.push($event)" data-testid="root">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					@for (option of options; track option) {
						<div brnComboboxItem [value]="option" [attr.data-testid]="option">{{ option }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class StateHost {
	public readonly options = ['One', 'Two', 'Three'];
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly openChanges: boolean[] = [];
}

describe('BrnCombobox, ported from the ng-primitives combobox composition suite › NgpCombobox programmatic state API', () => {
	let fixture: ComponentFixture<StateHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(): Promise<StateHost> {
		fixture = TestBed.createComponent(StateHost);
		await settle(fixture);
		return fixture.componentInstance;
	}

	it('opens, closes and toggles the dropdown through [open], emitting nothing, unlike ng-primitives [ngcbx-60]', async () => {
		const host = await mount();
		host.open.set(true);
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		expect(input().getAttribute('aria-expanded')).toBe('true');

		host.open.set(false);
		await until(fixture, () => expect(find('popup')).toBeNull());
		expect(input().getAttribute('aria-expanded')).toBe('false');

		host.open.set(!host.open());
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		expect(input().getAttribute('aria-expanded')).toBe('true');

		expect(host.openChanges).toEqual([]);
	});

	it('ignores pointerenter shortly after a keyboard-origin activation [ngcbx-63]', async () => {
		await mount();
		input().focus();
		await userEvent.keyboard('{ArrowUp}');
		await until(fixture, () => expect(get('Three').hasAttribute('data-highlighted')).toBe(true));

		get('One').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture);

		expect(get('Three').hasAttribute('data-highlighted')).toBe(true);
		expect(get('One').hasAttribute('data-highlighted')).toBe(false);
		expect(input().getAttribute('aria-activedescendant')).toBe(get('Three').id);
	});
});
