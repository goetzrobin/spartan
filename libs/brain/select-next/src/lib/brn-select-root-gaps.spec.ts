import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnSelectItemEquality, type BrnSelectItemToString, BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

interface User {
	readonly id: number;
	readonly name: string;
	readonly source: string;
}

const USERS: readonly User[] = [
	{ id: 1, name: 'Alice', source: 'item' },
	{ id: 2, name: 'Bob', source: 'item' },
];

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[multiple]="multiple()"
			[defaultOpen]="true"
			[value]="value()"
			[itemToStringLabel]="toLabel"
			[itemToStringValue]="toValue"
			[isItemEqualToValue]="equal()"
			(valueChange)="value.set($event)"
		>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (user of users; track user.id) {
					<div brnSelectItem [value]="user" [attr.data-testid]="user.name">{{ user.name }}</div>
				}
			</div>
		</div>
	`,
})
class ObjectHost {
	public readonly users = USERS;
	public readonly multiple = signal(false);
	public readonly value = signal<unknown>(null);
	public readonly equal = signal<BrnSelectItemEquality | undefined>(undefined);
	public readonly toLabel = ((item: User) => item.name) as BrnSelectItemToString;
	public readonly toValue = ((item: User) => String(item.id)) as BrnSelectItemToString;
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple [alignItemWithTrigger]="false" [defaultValue]="['item 80', 'item 90']">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal style="max-height: 200px; overflow-y: auto">
				@for (option of options; track option) {
					<div brnSelectItem [value]="option" [attr.data-testid]="option">
						<span brnSelectItemText>{{ option }}</span>
					</div>
				}
			</div>
		</div>
	`,
})
class ManyHost {
	public readonly options = Array.from({ length: 100 }, (_, index) => `item ${index}`);
}

async function render<Host>(host: new () => Host, setup: (host: Host) => void = () => undefined) {
	const fixture: ComponentFixture<Host> = TestBed.createComponent(host);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

describe('SelectRoot.test.tsx › more gaps on the rewrite', () => {
	it('scrolls the first selected item into view on open [sel-329]', async () => {
		const fixture = await render(ManyHost);

		await userEvent.click(get('trigger'));

		await until(fixture, () => {
			expect(get('item 80').hasAttribute('data-highlighted')).toBe(true);
		});
		await until(fixture, () => {
			const item = get('item 80').getBoundingClientRect();
			const popup = get('item 80').closest('[role="listbox"]')?.getBoundingClientRect();
			expect(popup !== undefined && item.top >= popup.top - 1 && item.bottom <= popup.bottom + 1).toBe(true);
		});
	});

	it('matches object values when the popup is mounted on the initial render [sel-340]', async () => {
		await render(ObjectHost, (host) => {
			host.value.set({ id: 2, name: 'Bob', source: 'value' });
			host.equal.set(((item: User, value: User) => item.id === value.id) as BrnSelectItemEquality);
		});

		expect(get('Bob').getAttribute('data-selected')).toBe('');
		expect(get('Alice').hasAttribute('data-selected')).toBe(false);
	});

	it('passes item as the first comparator argument in multiple mode [sel-341]', async () => {
		const fixture = await render(ObjectHost, (host) => {
			host.multiple.set(true);
			host.value.set([{ id: 2, name: 'Bob', source: 'selected' }]);
			host.equal.set(
				((item: User, value: User) =>
					item.id === value.id && item.source === 'item' && value.source === 'selected') as BrnSelectItemEquality,
			);
		});
		expect(get('Bob').getAttribute('data-selected')).toBe('');

		get('Bob').click();

		await until(fixture, () => {
			expect(get('Bob').hasAttribute('data-selected')).toBe(false);
		});
	});
});
