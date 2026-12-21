import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type BrnComboboxHighlightDetails, BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="items" (itemHighlighted)="highlights.push($event)">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class HighlightHost {
	public readonly items = ['apple', 'apricot', 'banana'];
	public readonly highlights: BrnComboboxHighlightDetails[] = [];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [open]="open()" (openChange)="openChanges.push($event)">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger>Open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					<div brnComboboxItem value="a">a</div>
				</div>
			</div>
		</div>
		<button type="button" data-testid="outside">outside</button>
	`,
})
class OpenHost {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly openChanges: boolean[] = [];
}

describe('ComboboxRoot.test.tsx › prop: onItemHighlighted on the rewrite', () => {
	let fixture: ComponentFixture<HighlightHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function highlightFirstWithKeyboard(): Promise<HighlightHost> {
		fixture = TestBed.createComponent(HighlightHost);
		await settle(fixture);
		const host = fixture.componentInstance;
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(host.highlights.at(-1)?.value).toBe('apple');
		});
		return host;
	}

	it('reports a pointer highlight after keyboard navigation [cbx-542]', async () => {
		const host = await highlightFirstWithKeyboard();
		await userEvent.hover(get('banana'));
		await until(fixture, () => {
			expect(host.highlights.at(-1)?.value).toBe('banana');
		});
		expect(host.highlights.at(-1)?.reason).toBe('pointer');
	});

	it('reports no keyboard reason when typing clears the highlight [cbx-543]', async () => {
		const host = await highlightFirstWithKeyboard();
		await userEvent.keyboard('a');
		await until(fixture, () => {
			expect(host.highlights.at(-1)?.value).toBeUndefined();
		});
		expect(host.highlights.at(-1)?.reason).toBe('none');
	});
});

describe('ComboboxRoot.test.tsx › prop: open and prop: onOpenChange on the rewrite', () => {
	let fixture: ComponentFixture<OpenHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(open: boolean | undefined): Promise<OpenHost> {
		fixture = TestBed.createComponent(OpenHost);
		fixture.componentInstance.open.set(open);
		await settle(fixture);
		return fixture.componentInstance;
	}

	it('controls the open state [cbx-549]', async () => {
		const host = await mount(false);
		await userEvent.click(input());
		await settle(fixture);
		expect(find('list')).toBeNull();
		host.open.set(true);
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
		});
		await userEvent.click(get('outside'));
		await settle(fixture);
		expect(find('list')).not.toBeNull();
	});

	it('fires when opening and closing [cbx-554]', async () => {
		const host = await mount(undefined);
		await userEvent.click(input());
		await until(fixture, () => {
			expect(host.openChanges.at(-1)).toBe(true);
		});
		await userEvent.click(get('outside'));
		await until(fixture, () => {
			expect(host.openChanges.at(-1)).toBe(false);
		});
	});
});
