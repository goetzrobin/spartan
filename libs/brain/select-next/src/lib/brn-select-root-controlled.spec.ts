import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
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
