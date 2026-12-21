import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [value]="value()" (valueChange)="changed($event)" keepMounted>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
		<button type="button" data-testid="set" (click)="value.set(next())">set</button>
	`,
})
class SelectedAnchorHost {
	public readonly items = signal<string[]>(['apple', 'banana', 'cherry']);
	public readonly value = signal<string[]>([]);
	public readonly next = signal<string[]>([]);

	public changed(value: unknown): void {
		if (Array.isArray(value)) this.value.set(value.filter((item): item is string => typeof item === 'string'));
	}
}

describe('ComboboxRoot.test.tsx selected anchor on the rewrite', () => {
	let fixture: ComponentFixture<SelectedAnchorHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(value: string[]): Promise<SelectedAnchorHost> {
		fixture = TestBed.createComponent(SelectedAnchorHost);
		fixture.componentInstance.value.set(value);
		await settle(fixture);
		return fixture.componentInstance;
	}

	function listShown(): boolean {
		return shownOnPage(find('list'));
	}

	async function openedOn(item: string | null): Promise<void> {
		await userEvent.click(input());
		await until(fixture, () => {
			expect(listShown()).toBe(true);
		});
		await until(fixture, () => {
			const highlighted = document.querySelector('[role="option"][data-highlighted]');
			expect(highlighted?.textContent.trim() ?? null).toBe(item);
		});
	}

	it('moves the anchor when the anchor item value changes [cbx-354]', async () => {
		const host = await mount(['apple', 'cherry']);
		host.items.set(['date', 'banana', 'cherry']);
		await settle(fixture);
		await openedOn('cherry');
	});

	it('moves the anchor to the next selected item when the anchor item leaves the list [cbx-355]', async () => {
		const host = await mount(['apple', 'cherry']);
		host.items.set(['banana', 'cherry']);
		await settle(fixture);
		await openedOn('cherry');
	});

	it('re-syncs selectedIndex after an external controlled update when closing [cbx-365]', async () => {
		const host = await mount(['apple']);
		await openedOn('apple');
		host.next.set(['cherry']);
		await userEvent.click(get('set'));
		await until(fixture, () => {
			expect(listShown()).toBe(false);
		});
		await openedOn('cherry');
	});

	it('clears selectedIndex when all values are removed externally while closed (no items prop) [cbx-366]', async () => {
		const host = await mount(['apple', 'banana']);
		await openedOn('apple');
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(listShown()).toBe(false);
		});
		host.next.set([]);
		await userEvent.click(get('set'));
		await openedOn(null);
		expect(get('banana').hasAttribute('data-highlighted')).toBe(false);
	});
});
