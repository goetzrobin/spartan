import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type BrnComboboxInputValueChangeDetails, BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[multiple]="multiple()"
			[defaultOpen]="open()"
			(inputValueChangeDetails)="inputChanges.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class PropMultipleHost {
	public readonly multiple = signal(false);
	public readonly open = signal(false);
	public readonly items = signal<readonly string[]>(['a', 'b', 'c']);
	public readonly inputChanges: BrnComboboxInputValueChangeDetails[] = [];
}

interface Mount {
	readonly multiple?: boolean;
	readonly open?: boolean;
	readonly items?: readonly string[];
}

describe('ComboboxRoot.test.tsx › prop: multiple on the rewrite', () => {
	let fixture: ComponentFixture<PropMultipleHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(options: Mount): Promise<PropMultipleHost> {
		fixture = TestBed.createComponent(PropMultipleHost);
		const host = fixture.componentInstance;
		host.multiple.set(options.multiple ?? false);
		host.open.set(options.open ?? false);
		if (options.items !== undefined) host.items.set(options.items);
		await settle(fixture);
		return host;
	}

	it('"single" selects and closes, then reopens with selection focused [cbx-468]', async () => {
		await mount({ open: true });
		await userEvent.click(get('b'));
		await until(fixture, () => {
			expect(find('list')).toBeNull();
		});
		expect(input().value).toBe('b');
		await userEvent.click(input());
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
		});
		expect(get('b').getAttribute('aria-selected')).toBe('true');
	});

	it('"multiple" clears uncontrolled input after select when filtering [cbx-470]', async () => {
		await mount({ multiple: true, items: ['apple', 'banana'] });
		await userEvent.type(input(), 'app');
		await until(fixture, () => {
			expect(find('apple')?.hidden).toBe(false);
		});
		await userEvent.click(get('apple'));
		await until(fixture, () => {
			expect(input().value).toBe('');
		});
	});

	it('"multiple" clears typed input on close when no selection made [cbx-488]', async () => {
		const host = await mount({ multiple: true, open: true, items: ['apple', 'banana'] });
		await userEvent.type(input(), 'app');
		await settle(fixture);
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(find('list')).toBeNull();
		});
		expect(input().value).toBe('');
		expect(host.inputChanges.at(-1)?.value).toBe('');
		expect(host.inputChanges.at(-1)?.reason).toBe('input-clear');
	});

	it('"single" clears typed input on close when no selection made (input outside popup) [cbx-490]', async () => {
		const host = await mount({ open: true, items: ['apple', 'banana'] });
		await userEvent.type(input(), 'zz');
		await settle(fixture);
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(find('list')).toBeNull();
		});
		expect(input().value).toBe('');
		expect(host.inputChanges.at(-1)?.value).toBe('');
		expect(host.inputChanges.at(-1)?.reason).toBe('input-clear');
	});
});
