import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

interface Person {
	readonly id: string;
}

const ALICE: Person = { id: 'alice' };
const BOB: Person = { id: 'bob' };
const CAROL: Person = { id: 'carol' };

function sameId(item: unknown, selected: unknown): boolean {
	return (item as Person).id === (selected as Person).id;
}

function item(name: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
		(candidate) => (candidate.textContent ?? '').trim() === name,
	);
	if (found === undefined) throw new Error(`Select root spec: no option named "${name}".`);
	return found;
}

async function render<Host>(host: new () => Host): Promise<ComponentFixture<Host>> {
	const fixture = TestBed.createComponent(host);
	await settle(fixture);
	return fixture;
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect defaultOpen value="b">
			<button brnSelectTrigger><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="a">a</div>
				<div brnSelectItem value="b">b</div>
				<div brnSelectSeparator orientation="vertical" data-testid="separator"></div>
			</div>
		</div>
	`,
})
class InitiallyOpenHost {}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[open]="true"
			[modal]="false"
			[value]="value()"
			[isItemEqualToValue]="compareById() ? sameId : is"
			(valueChange)="changes.push($event)"
		>
			<button brnSelectTrigger><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (person of options(); track person.id) {
					<div brnSelectItem [value]="person">{{ person.id }}</div>
				}
			</div>
		</div>
		<button data-testid="update" (click)="update()">Update selection</button>
	`,
})
class ComparatorHost {
	public readonly sameId = sameId;
	public readonly is = Object.is;
	public readonly compareById = signal(false);
	public readonly value = signal<Person>(ALICE);
	public readonly options = signal<readonly Person[]>([ALICE, BOB, CAROL]);
	public readonly changes: unknown[] = [];

	public update(): void {
		this.compareById.set(true);
		this.value.set({ id: 'bob' });
		this.options.set([ALICE, BOB]);
	}
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[multiple]="multiple()"
			[open]="true"
			[modal]="false"
			[value]="value()"
			(valueChange)="changes.push($event)"
		>
			<button brnSelectTrigger><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (name of options(); track name) {
					<div brnSelectItem [value]="name">{{ name }}</div>
				}
			</div>
		</div>
		<button data-testid="update" (click)="update()">Update options and value</button>
		<output data-testid="value">{{ value() }}</output>
	`,
})
class RemovingHost {
	public readonly multiple = signal(false);
	public readonly value = signal<string | readonly string[]>('dave');
	public readonly next = signal<string | readonly string[]>('bob');
	public readonly options = signal<readonly string[]>(['alice', 'bob', 'carol', 'dave']);
	public readonly changes: unknown[] = [];

	public update(): void {
		this.options.set(['alice', 'bob']);
		this.value.set(this.next());
	}
}

describe('<Select.Root />', () => {
	it('exposes the orientation attribute rendered by Separator [sel-171]', async () => {
		const fixture = await render(InitiallyOpenHost);

		await until(fixture, () => {
			expect(get('separator').getAttribute('data-orientation')).toBe('vertical');
		});
	});

	it('renders the separator as a presentational element, so the listbox owns only options and groups', async () => {
		const fixture = await render(InitiallyOpenHost);

		await until(fixture, () => {
			expect(get('separator').getAttribute('role')).toBe('presentation');
		});
		expect(get('separator').hasAttribute('aria-orientation')).toBe(false);
	});

	describe('prop: value', () => {
		it('selects the controlled value when the popup is mounted on the initial render [sel-186]', async () => {
			const fixture = await render(InitiallyOpenHost);

			await until(fixture, () => {
				expect(item('b').getAttribute('data-selected')).toBe('');
			});
			expect(item('a').hasAttribute('data-selected')).toBe(false);
		});

		it.each([
			{ name: 'single', multiple: false, initialValue: 'dave', nextValue: 'bob' },
			{ name: 'multiple', multiple: true, initialValue: ['dave'], nextValue: ['bob'] },
		])(
			'keeps a new controlled value and focus in $name mode when the previous item is removed in the same update [sel-188]',
			async ({ multiple, initialValue, nextValue }) => {
				const fixture = TestBed.createComponent(RemovingHost);
				fixture.componentInstance.multiple.set(multiple);
				fixture.componentInstance.value.set(initialValue);
				fixture.componentInstance.next.set(nextValue);
				await settle(fixture);
				await until(fixture, () => {
					expect(item('dave').getAttribute('data-selected')).toBe('');
				});
				const alice = item('alice');
				alice.focus();
				await settle(fixture);
				expect(document.activeElement).toBe(alice);
				expect(alice.getAttribute('data-highlighted')).toBe('');

				get('update').click();
				await settle(fixture);

				expect(fixture.componentInstance.value()).toEqual(nextValue);
				expect(item('bob').getAttribute('data-selected')).toBe('');
				expect(fixture.componentInstance.changes).toEqual([]);
				expect(document.activeElement).toBe(alice);
				expect(alice.getAttribute('data-highlighted')).toBe('');

				await userEvent.keyboard('{ArrowDown}');
				await until(fixture, () => {
					expect(document.activeElement).toBe(item('bob'));
				});
			},
		);

		it('uses the current comparator when options and value change together [sel-190]', async () => {
			const fixture = await render(ComparatorHost);
			await until(fixture, () => {
				expect(item('alice').getAttribute('data-selected')).toBe('');
			});

			get('update').click();
			await settle(fixture);

			expect(document.querySelectorAll('[role="option"]')).toHaveLength(2);
			expect(item('bob').getAttribute('data-selected')).toBe('');
			expect(fixture.componentInstance.changes).toEqual([]);
		});
	});
});
