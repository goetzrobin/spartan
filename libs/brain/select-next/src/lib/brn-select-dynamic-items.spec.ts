import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnSelectItemToString, BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[multiple]="multiple()"
			[defaultOpen]="defaultOpen()"
			[value]="value()"
			(valueChange)="changed($event)"
		>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value data-testid="value" /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of items(); track item) {
					<div brnSelectItem [value]="item" [attr.data-testid]="'option-' + item">{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class ControlledHost {
	public readonly items = signal<readonly string[]>(['a', 'b', 'c']);
	public readonly value = signal<unknown>('c');
	public readonly multiple = signal(false);
	public readonly defaultOpen = signal(false);
	public readonly changes: unknown[] = [];

	protected changed(value: unknown): void {
		this.changes.push(value);
		this.value.set(value);
	}
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [multiple]="multiple()" [defaultValue]="initial()">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value data-testid="value" /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of items(); track item) {
					<div brnSelectItem [value]="item" [attr.data-testid]="'option-' + item">{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class UncontrolledHost {
	public readonly items = signal<readonly string[]>(['a', 'b', 'c']);
	public readonly initial = signal<unknown>('b');
	public readonly multiple = signal(false);
}

interface User {
	readonly name: string;
}

const createUsers = (): readonly User[] => [{ name: 'alice' }, { name: 'bob' }];

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [value]="value()" [itemToStringLabel]="label" (valueChange)="changed($event)">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (user of users(); track user.name) {
					<div brnSelectItem [value]="user">{{ user.name }}</div>
				}
			</div>
		</div>
	`,
})
class UsersHost {
	public readonly users = signal(createUsers());
	public readonly value = signal<unknown>(this.users()[1]);
	public readonly changes: unknown[] = [];
	public readonly label = ((user: User) => user.name) as BrnSelectItemToString;

	protected changed(value: unknown): void {
		this.changes.push(value);
		this.value.set(value);
	}
}

async function render<Host>(host: new () => Host, setup: (host: Host) => void = () => undefined) {
	const fixture: ComponentFixture<Host> = TestBed.createComponent(host);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function selected(name: string): boolean {
	return get(`option-${name}`).hasAttribute('data-selected');
}

function anySelected(): boolean {
	return Array.from(document.querySelectorAll('[role="option"]')).some((option) =>
		option.hasAttribute('data-selected'),
	);
}

async function open(fixture: ComponentFixture<unknown>): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(document.querySelector<HTMLElement>('[role="listbox"]')?.checkVisibility()).toBe(true);
	});
	await settle(fixture);
}

describe('SelectRoot.test.tsx › dynamic items on the rewrite', () => {
	it('unselects the selected item if removed [sel-292]', async () => {
		const fixture = await render(ControlledHost, (host) => host.value.set('a'));
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(selected('a')).toBe(true);
		});
		expect(get('value').textContent?.trim()).toBe('a');

		fixture.componentInstance.items.set(['b', 'c']);
		await settle(fixture);
		expect(selected('b')).toBe(false);

		fixture.componentInstance.items.set(['a', 'b', 'c']);
		await settle(fixture);
		expect(selected('a')).toBe(false);
	});

	it('resets the value when the selected item is replaced and the item count is unchanged [sel-293]', async () => {
		const fixture = await render(ControlledHost);
		expect(get('trigger').textContent?.trim()).toBe('c');
		await open(fixture);

		fixture.componentInstance.items.set(['a', 'b', 'd']);

		await until(fixture, () => {
			expect(fixture.componentInstance.changes.at(-1)).toBe(null);
		});
	});

	it('resets the value when every item is replaced and the item count is unchanged [sel-294]', async () => {
		const fixture = await render(ControlledHost);
		await open(fixture);

		fixture.componentInstance.items.set(['x', 'y', 'z']);

		await until(fixture, () => {
			expect(fixture.componentInstance.changes.at(-1)).toBe(null);
		});
	});

	it('keeps the value when item values are recreated without isItemEqualToValue [sel-560]', async () => {
		const fixture = await render(UsersHost);
		await open(fixture);
		expect(get('trigger').textContent?.trim()).toBe('bob');

		fixture.componentInstance.users.set(createUsers());
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([]);
		expect(get('trigger').textContent?.trim()).toBe('bob');
	});

	it('resets to default when the selected item is removed from the list [sel-296]', async () => {
		const fixture = await render(UncontrolledHost);
		await open(fixture);
		await userEvent.click(get('option-c'));
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		});

		fixture.componentInstance.items.set(['a', 'b']);

		await until(fixture, () => {
			expect(get('trigger').textContent?.trim()).toBe('b');
		});
		await open(fixture);
		await until(fixture, () => {
			expect(get('option-b').getAttribute('data-selected')).toBe('');
		});
	});

	it('resets via onValueChange and does not break in controlled mode when the selected item is removed [sel-297]', async () => {
		const fixture = await render(ControlledHost);
		expect(get('trigger').textContent?.trim()).toBe('c');

		fixture.componentInstance.items.set(['a', 'b']);
		await settle(fixture);
		await open(fixture);

		expect(find('option-a')).not.toBe(null);
		expect(anySelected()).toBe(false);
	});

	it('falls back to null when both selected and initial default are removed (uncontrolled) [sel-301]', async () => {
		const fixture = await render(UncontrolledHost);
		await open(fixture);
		await userEvent.click(get('option-c'));
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		});

		fixture.componentInstance.items.set(['a', 'c']);
		await settle(fixture);
		fixture.componentInstance.items.set(['a']);

		await until(fixture, () => {
			expect(get('trigger').textContent?.trim()).toBe('');
		});
		await open(fixture);
		expect(anySelected()).toBe(false);
	});

	it('falls back to null when both selected and initial default are removed (controlled) [sel-302]', async () => {
		const fixture = await render(ControlledHost);

		fixture.componentInstance.items.set(['a', 'c']);
		await settle(fixture);
		fixture.componentInstance.items.set(['a']);
		await settle(fixture);
		await open(fixture);

		expect(anySelected()).toBe(false);
	});

	it('removes selections replaced without changing the item count [sel-314]', async () => {
		const fixture = await render(ControlledHost, (host) => {
			host.multiple.set(true);
			host.defaultOpen.set(true);
			host.value.set(['a', 'c']);
		});
		await until(fixture, () => {
			expect(selected('a')).toBe(true);
		});
		expect(selected('c')).toBe(true);

		fixture.componentInstance.items.set(['a', 'b', 'd']);

		await until(fixture, () => {
			expect(fixture.componentInstance.changes.at(-1)).toEqual(['a']);
		});
		expect(selected('a')).toBe(true);
		expect(selected('d')).toBe(false);
	});
});
