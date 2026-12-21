import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type BrnComboboxHighlightDetails, BrnComboboxImports } from '../index';
import { find, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[autoHighlight]="true"
			[defaultOpen]="defaultOpen()"
			[items]="items()"
			(itemHighlighted)="highlights.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class HighlightCallbackHost {
	public readonly items = signal<string[]>([]);
	public readonly defaultOpen = signal(false);
	public readonly highlights: BrnComboboxHighlightDetails[] = [];
}

describe('ComboboxRoot.test.tsx highlighted callback on the rewrite', () => {
	let fixture: ComponentFixture<HighlightCallbackHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(items: string[], defaultOpen: boolean): Promise<HighlightCallbackHost> {
		fixture = TestBed.createComponent(HighlightCallbackHost);
		fixture.componentInstance.items.set(items);
		fixture.componentInstance.defaultOpen.set(defaultOpen);
		await settle(fixture);
		return fixture.componentInstance;
	}

	function listShown(): boolean {
		return shownOnPage(find('list'));
	}

	it('updates highlighted callback with newly filtered first item [cbx-538]', async () => {
		const host = await mount(['banana', 'apple', 'apricot'], true);
		await until(fixture, () => {
			expect(listShown()).toBe(true);
		});
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(host.highlights.length).toBeGreaterThan(0);
		});
		expect(host.highlights.at(-1)?.value).toBe('banana');
		host.highlights.length = 0;
		await userEvent.type(input(), 'ap');
		await until(fixture, () => {
			expect(host.highlights.length).toBeGreaterThan(0);
		});
		const last = host.highlights.at(-1);
		expect(last?.value).toBe('apple');
		expect(last?.reason).toBe('none');
		expect(last?.index).toBe(0);
	});

	it('fires a single clearing highlight on Enter selection [cbx-539]', async () => {
		const host = await mount(['Apple', 'Apricot', 'Banana'], false);
		await userEvent.click(input());
		await until(fixture, () => {
			expect(listShown()).toBe(true);
		});
		await userEvent.type(input(), 'app');
		host.highlights.length = 0;
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		const clearing = host.highlights.filter((details) => details.value === undefined || details.value === null);
		expect(clearing.length).toBe(1);
		const after = host.highlights.slice(host.highlights.indexOf(clearing[0] as BrnComboboxHighlightDetails) + 1);
		expect(after.every((details) => details.value === undefined || details.value === null)).toBe(true);
	});
});
