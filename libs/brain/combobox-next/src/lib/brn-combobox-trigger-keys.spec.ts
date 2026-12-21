import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { brnMultiplePopup } from './brn-combobox-multiple-testing.test';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [readOnly]="readOnly()" (openChange)="openChanges.push($event)">
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					<div brnComboboxItem value="a">a</div>
					<div brnComboboxItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class TriggerKeysHost {
	public readonly readOnly = signal(false);
	public readonly openChanges: boolean[] = [];
}

describe('ComboboxTrigger.test.tsx keyboard on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(readOnly = false): Promise<TriggerKeysHost> {
		const created = TestBed.createComponent(TriggerKeysHost);
		fixture = created;
		created.componentInstance.readOnly.set(readOnly);
		await settle(fixture);
		return created.componentInstance;
	}

	function listShown(): boolean {
		return shownOnPage(find('list'));
	}

	it('opens popup when pressing ArrowDown or ArrowUp [cbx-687]', async () => {
		await mount();
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(listShown()).toBe(true);
		});
		expect(document.activeElement).toBe(input());
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(listShown()).toBe(false);
		});
		get('trigger').focus();
		await userEvent.keyboard('{ArrowUp}');
		await until(fixture, () => {
			expect(listShown()).toBe(true);
		});
		expect(document.activeElement).toBe(input());
	});

	it('seeds the first item on ArrowDown and the last on ArrowUp, as the input does', async () => {
		await mount();
		const highlighted = (): string | undefined =>
			document.querySelector('[role="option"][data-highlighted]')?.textContent.trim();
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(highlighted()).toBe('a');
		});
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(listShown()).toBe(false);
		});
		get('trigger').focus();
		await userEvent.keyboard('{ArrowUp}');
		await until(fixture, () => {
			expect(highlighted()).toBe('b');
		});
	});

	it('closes a popup opened with an arrow key [cbx-685]', async () => {
		await mount();
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(listShown()).toBe(true);
		});
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(listShown()).toBe(false);
		});
	});

	for (const [name, key] of [
		['ArrowDown', '{ArrowDown}'],
		['ArrowUp', '{ArrowUp}'],
		['Enter', '{Enter}'],
		['Space', ' '],
	] as const) {
		it(`opens on ${name} when readOnly [cbx-681]`, async () => {
			const host = await mount(true);
			get('trigger').focus();
			await userEvent.keyboard(key);
			await until(fixture, () => {
				expect(listShown()).toBe(true);
			});
			expect(host.openChanges).toEqual([true]);
		});
	}

	it('anchors to the first selected item when opened with the keyboard [cbx-351]', async () => {
		const created = await brnMultiplePopup(['banana', 'cherry']);
		fixture = created;
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(created, () => {
			expect(get('banana').hasAttribute('data-highlighted')).toBe(true);
		});
		expect(get('cherry').hasAttribute('data-highlighted')).toBe(false);
	});
});
