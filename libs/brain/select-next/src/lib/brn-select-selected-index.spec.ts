import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnSelectItemEquality, type BrnSelectItemToString, BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

interface Person {
	readonly id: string;
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [value]="value()" [open]="true" [modal]="false">
			<button brnSelectTrigger><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (option of options(); track option) {
					<div brnSelectItem [value]="overrides()[option] ?? option">{{ option }}</div>
				}
			</div>
		</div>
	`,
})
class OpenSelectHost {
	public readonly value = signal('a');
	public readonly options = signal<readonly string[]>(['a', 'b']);
	public readonly overrides = signal<Record<string, string>>({});
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [value]="value()">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectItem value="a">a</div>
				<div brnSelectItem value="b">b</div>
				<div brnSelectItem value="c">c</div>
			</div>
		</div>
	`,
})
class ControlledClosedHost {
	public readonly value = signal('a');
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[defaultValue]="{ id: 'b' }"
			[isItemEqualToValue]="sameId"
			[itemToStringLabel]="byId"
			[(open)]="open"
		>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (id of ids; track id) {
					<div brnSelectItem [value]="{ id }">{{ id }}</div>
				}
			</div>
		</div>
	`,
})
class NewObjectsHost {
	public readonly ids = ['a', 'b', 'c'];
	public readonly open = signal(false);
	public readonly sameId = ((item: Person, selected: Person) => item.id === selected.id) as BrnSelectItemEquality;
	public readonly byId = ((item: Person) => item.id) as BrnSelectItemToString;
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

describe('SelectRoot.test.tsx › selected index on the rewrite', () => {
	it('highlights an open item whose value changes to the selected value [sel-563]', async () => {
		const fixture = await render(OpenSelectHost, (host) => {
			host.value.set('z');
			host.options.set(['a', 'b', 'c']);
		});
		const c = option('c');
		expect(c.hasAttribute('data-highlighted')).toBe(false);

		fixture.componentInstance.overrides.set({ c: 'z' });

		await until(fixture, () => {
			expect(c.hasAttribute('data-highlighted')).toBe(true);
		});
	});

	it('highlights the selected item when it mounts after the value changed while open [sel-562]', async () => {
		const fixture = await render(OpenSelectHost, (host) => {
			host.value.set('a');
			host.options.set(['a', 'b']);
		});
		await until(fixture, () => {
			expect(highlighted('a')).toBe(true);
		});

		fixture.componentInstance.value.set('c');
		await settle(fixture);
		expect(highlighted('a')).toBe(true);

		fixture.componentInstance.options.set(['a', 'b', 'c']);
		await until(fixture, () => {
			expect(highlighted('c')).toBe(true);
		});
	});

	it('opens on the selected item after the controlled value changed while closed [sel-564]', async () => {
		const fixture = await render(ControlledClosedHost);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(highlighted('a')).toBe(true);
		});
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(get('popup').checkVisibility()).toBe(false);
		});

		fixture.componentInstance.value.set('c');
		await settle(fixture);
		await userEvent.click(get('trigger'));

		await until(fixture, () => {
			expect(highlighted('c')).toBe(true);
		});
	});

	it('opens on the selected item when item values are new objects on every render [sel-565]', async () => {
		const fixture = await render(NewObjectsHost);

		await userEvent.click(get('trigger'));

		await until(fixture, () => {
			expect(highlighted('b')).toBe(true);
		});
	});
});
