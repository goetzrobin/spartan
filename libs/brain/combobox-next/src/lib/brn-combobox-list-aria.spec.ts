import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { settle } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox defaultOpen [multiple]="multiple()" [readOnly]="readOnly()">
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="a">a</div>
				</div>
			</div>
		</div>
	`,
})
class ListHost {
	public readonly multiple = signal(false);
	public readonly readOnly = signal(false);
}

function listbox(): HTMLElement {
	const element = document.querySelector<HTMLElement>('[role="listbox"]');
	if (element === null) throw new Error('no listbox');
	return element;
}

describe('BrnComboboxList aria', () => {
	let fixture: ComponentFixture<ListHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(options: { multiple?: boolean; readOnly?: boolean }): Promise<void> {
		fixture = TestBed.createComponent(ListHost);
		fixture.componentInstance.multiple.set(options.multiple ?? false);
		fixture.componentInstance.readOnly.set(options.readOnly ?? false);
		await settle(fixture);
	}

	it('sets role=listbox and aria-multiselectable in multiple mode [cbx-240]', async () => {
		await mount({ multiple: true });
		expect(listbox().getAttribute('aria-multiselectable')).toBe('true');
	});

	it('sets aria-readonly on the listbox when the root is readOnly [cbx-241]', async () => {
		await mount({ readOnly: true });
		expect(listbox().getAttribute('aria-readonly')).toBe('true');
	});

	it('does not set aria-readonly on the listbox by default [cbx-243]', async () => {
		await mount({});
		expect(listbox().hasAttribute('aria-readonly')).toBe(false);
	});
});
