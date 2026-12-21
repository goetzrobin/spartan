import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnSelectItemEquality, type BrnSelectItemToString, BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

interface Keyed {
	readonly id: string | number;
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple [open]="true" [defaultValue]="['a']" (valueChange)="changes.push($event)">
			<button brnSelectTrigger><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of items(); track item) {
					<div brnSelectItem [value]="item">{{ item }}</div>
				}
			</div>
		</div>
		<button type="button" data-testid="add" (click)="items.set([...items(), 'c'])">Add C</button>
	`,
})
class GrowingHost {
	public readonly items = signal<readonly string[]>(['a', 'b']);
	public readonly changes: unknown[] = [];
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple [defaultValue]="start()">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				@if (!trimmed()) {
					<div brnSelectItem [value]="replaceA() ? 'x' : 'a'">{{ replaceA() ? 'x' : 'a' }}</div>
				}
				<div brnSelectItem value="b">b</div>
				<div brnSelectItem value="c">c</div>
			</div>
		</div>
	`,
})
class AnchorHost {
	public readonly start = signal<readonly string[]>(['a', 'c']);
	public readonly replaceA = signal(false);
	public readonly trimmed = signal(false);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple [value]="value()" [isItemEqualToValue]="comparer()">
			<button brnSelectTrigger data-testid="trigger">value</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				@for (option of options; track option.id) {
					<div brnSelectItem [value]="option">
						<span brnSelectItemText>opt-{{ option.id }}</span>
					</div>
				}
			</div>
		</div>
	`,
})
class ComparerIdentityHost {
	public readonly options: readonly Keyed[] = [{ id: 0 }, { id: 1 }, { id: 2 }, { id: 3 }];
	public readonly value = signal<readonly Keyed[]>([{ id: 2 }, { id: 3 }]);
	public readonly comparer = signal<BrnSelectItemEquality>(sameId());
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple [(value)]="value" [isItemEqualToValue]="comparer" [itemToStringLabel]="byId">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (id of ids; track id) {
					<div brnSelectItem [value]="{ id }">{{ id }}</div>
				}
			</div>
		</div>
	`,
})
class RecreatedValuesHost {
	public readonly ids = ['a', 'b', 'c'];
	public readonly value = signal<unknown>([{ id: 'b' }, { id: 'c' }]);
	public readonly comparer = sameId();
	public readonly byId = ((item: Keyed) => String(item.id)) as BrnSelectItemToString;
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple [defaultValue]="['spinach', 'plum']">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectGroup>
					<div brnSelectGroupLabel>Vegetables</div>
					<div brnSelectItem value="artichoke">artichoke</div>
					<div brnSelectItem value="spinach">spinach</div>
				</div>
				<div brnSelectGroup>
					<div brnSelectGroupLabel>Fruits</div>
					<div brnSelectItem value="apple">apple</div>
					<div brnSelectItem value="plum">plum</div>
				</div>
			</div>
		</div>
	`,
})
class GroupsHost {}

function sameId(): BrnSelectItemEquality {
	return ((item: Keyed, selected: Keyed) => item.id === selected.id) as BrnSelectItemEquality;
}

async function render<Host>(host: new () => Host, setup: (host: Host) => void = () => undefined) {
	const fixture: ComponentFixture<Host> = TestBed.createComponent(host);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function option(name: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
		(element) => element.textContent?.trim() === name,
	);
	if (found === undefined) throw new Error(`no option named ${name}`);
	return found;
}

function highlighted(name: string): boolean {
	return option(name).hasAttribute('data-highlighted');
}

async function open(fixture: ComponentFixture<unknown>): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => {
		expect(get('popup').checkVisibility()).toBe(true);
	});
}

async function openAndEscape(fixture: ComponentFixture<unknown>): Promise<void> {
	await open(fixture);
	await userEvent.keyboard('{Escape}');
	await until(fixture, () => {
		expect(get('popup').checkVisibility()).toBe(false);
	});
}

describe('SelectRoot.test.tsx › prop: multiple anchors on the rewrite', () => {
	it('keeps the selection when items are added and none of the selected ones are removed [sel-316]', async () => {
		const fixture = await render(GrowingHost);
		await until(fixture, () => {
			expect(option('a').getAttribute('data-selected')).toBe('');
		});

		get('add').click();
		await until(fixture, () => {
			expect(option('c')).not.toBe(null);
		});

		expect(fixture.componentInstance.changes).toEqual([]);
		expect(option('a').getAttribute('data-selected')).toBe('');
	});

	it('re-elects the anchor when the anchor item value changes in place [sel-321]', async () => {
		const fixture = await render(AnchorHost);
		await openAndEscape(fixture);

		fixture.componentInstance.replaceA.set(true);
		await settle(fixture);
		await open(fixture);

		await until(fixture, () => {
			expect(highlighted('c')).toBe(true);
		});
		expect(highlighted('x')).toBe(false);
	});

	it('moves the anchor to the next selected item when the anchor item leaves the list [sel-322]', async () => {
		const fixture = await render(AnchorHost, (host) => host.start.set(['a', 'b', 'c']));
		await openAndEscape(fixture);

		fixture.componentInstance.trimmed.set(true);
		await settle(fixture);
		await open(fixture);

		await until(fixture, () => {
			expect(highlighted('b')).toBe(true);
		});
		expect(highlighted('c')).toBe(false);
	});

	it('re-anchors backwards when a new isItemEqualToValue identity re-runs every item [sel-323]', async () => {
		const fixture = await render(ComparerIdentityHost);
		await open(fixture);
		await until(fixture, () => {
			expect(highlighted('opt-2')).toBe(true);
		});
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(get('popup').checkVisibility()).toBe(false);
		});

		fixture.componentInstance.value.set([{ id: 0 }, { id: 1 }]);
		fixture.componentInstance.comparer.set(sameId());
		await settle(fixture);
		await open(fixture);

		await until(fixture, () => {
			expect(highlighted('opt-0')).toBe(true);
		});
		expect(highlighted('opt-1')).toBe(false);
	});

	it('keeps the highlight on an item deselected with the keyboard when item values are recreated [sel-561]', async () => {
		const fixture = await render(RecreatedValuesHost);

		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(document.activeElement).toBe(option('b'));
		});
		expect(highlighted('b')).toBe(true);

		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(option('b').getAttribute('aria-selected')).toBe('false');
		});
		expect(highlighted('b')).toBe(true);
		expect(document.activeElement).toBe(option('b'));
	});

	it('anchors to the first selected item in rendered order across groups [sel-328]', async () => {
		const fixture = await render(GroupsHost);

		await userEvent.click(get('trigger'));

		await until(fixture, () => {
			expect(highlighted('spinach')).toBe(true);
		});
		expect(highlighted('plum')).toBe(false);
	});
});
