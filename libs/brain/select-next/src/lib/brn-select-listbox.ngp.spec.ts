import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, find, focused, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[multiple]="multiple()"
			[disabled]="disabled()"
			[value]="value()"
			[defaultValue]="defaultValue()"
			[alignItemWithTrigger]="false"
			(valueChange)="changes.push($event)"
		>
			<button brnSelectTrigger data-testid="trigger">Pick</button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectGroup>
					<div brnSelectGroupLabel data-testid="label">Things</div>
					@for (item of items(); track item) {
						<div brnSelectItem [value]="item" [disabled]="item === off()" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ListboxHost {
	public readonly items = signal(['One', 'Two', 'Three']);
	public readonly off = signal<string | null>(null);
	public readonly multiple = signal(false);
	public readonly disabled = signal(false);
	public readonly value = signal<unknown>(undefined);
	public readonly defaultValue = signal<unknown>(null);
	public readonly changes: unknown[] = [];
}

type Fixture = ComponentFixture<ListboxHost>;

async function open(setup: (host: ListboxHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(ListboxHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	get('trigger').focus();
	await userEvent.keyboard('{ArrowDown}');
	await until(fixture, () => expect(listbox()).not.toBeNull());
	return fixture;
}

function listbox(): HTMLElement {
	const element = accessible('listbox');
	if (element === null) throw new Error('no open listbox');
	return element;
}

function lit(): string | null {
	return document.querySelector('[role="option"][data-highlighted]')?.getAttribute('data-testid') ?? null;
}

function chosen(): (string | null)[] {
	const items = document.querySelectorAll('[role="option"][aria-selected="true"]');
	return Array.from(items, (item) => item.getAttribute('data-testid'));
}

async function press(fixture: Fixture, keys: string, expected: string): Promise<void> {
	await userEvent.keyboard(keys);
	await until(fixture, () => expect(lit()).toBe(expected));
}

describe('ng-primitives listbox › roles & attributes', () => {
	it('should initialise with an id and nothing selected [nglb-3, nglb-18, nglb-26]', async () => {
		await open();

		expect(listbox().id).not.toBe('');
		expect(document.querySelectorAll(`[id="${listbox().id}"]`)).toHaveLength(1);
		expect(chosen()).toEqual([]);
	});

	it('should set aria-multiselectable when multiple [nglb-24, ngsel-104]', async () => {
		await open((host) => host.multiple.set(true));

		expect(listbox().getAttribute('aria-multiselectable')).toBe('true');
	});

	it('leaves aria-multiselectable out in single mode, where ng-primitives writes false [nglb-25, ngsel-103]', async () => {
		await open();

		expect(listbox().hasAttribute('aria-multiselectable')).toBe(false);
	});

	it('moves DOM focus to the active option, where ng-primitives sets aria-activedescendant [nglb-27]', async () => {
		const fixture = await open();
		await until(fixture, () => expect(focused()).toBe('One'));

		expect(lit()).toBe('One');
		expect(listbox().hasAttribute('aria-activedescendant')).toBe(false);
	});

	it('hides the group label from the list, where ng-primitives gives it role="presentation" [nglb-61, nglb-84]', async () => {
		await open();

		expect(get('label').hasAttribute('role')).toBe(false);
		expect(get('label').getAttribute('aria-hidden')).toBe('true');
		expect(listbox().querySelector('[role="group"]')?.getAttribute('aria-labelledby')).toBe(get('label').id);
	});
});

describe('ng-primitives listbox › selection', () => {
	it('should reflect the value input on the options [nglb-44]', async () => {
		await open((host) => host.value.set('Two'));

		expect(chosen()).toEqual(['Two']);
		expect(get('Two').getAttribute('data-selected')).toBe('');
		expect(get('One').hasAttribute('data-selected')).toBe(false);
	});

	it('should apply data-selected attribute when item is selected [sel-121]', async () => {
		const fixture = await open();
		await userEvent.click(get('One'));
		await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('false'));
		await until(fixture, () => expect(accessible('listbox')).toBeNull());

		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(get('One').getAttribute('data-selected')).toBe(''));
		expect(get('Two').hasAttribute('data-selected')).toBe(false);
	});

	it('should emit valueChange on click but keep the bound value when the parent does not take it [nglb-77]', async () => {
		const fixture = await open((host) => {
			host.multiple.set(true);
			host.value.set(['One']);
		});

		await userEvent.click(get('Two'));
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([['One', 'Two']]);
		expect(chosen()).toEqual(['One']);
	});

	it('should select the default value on init and let a click override it [nglb-78, nglb-79]', async () => {
		const fixture = await open((host) => {
			host.multiple.set(true);
			host.defaultValue.set(['Two']);
		});
		expect(chosen()).toEqual(['Two']);

		await userEvent.click(get('Two'));
		await userEvent.click(get('One'));

		await until(fixture, () => expect(chosen()).toEqual(['One']));
	});

	it('should prefer a controlled value over the default value [nglb-80]', async () => {
		await open((host) => {
			host.value.set('One');
			host.defaultValue.set('Two');
		});

		expect(chosen()).toEqual(['One']);
	});
});

describe('ng-primitives listbox › disabled options', () => {
	it('stops on a disabled option with the arrow keys, where ng-primitives skips it [nglb-55]', async () => {
		const fixture = await open((host) => host.off.set('Two'));
		await until(fixture, () => expect(lit()).toBe('One'));

		await press(fixture, '{ArrowDown}', 'Two');
		await press(fixture, '{ArrowDown}', 'Three');
	});

	it('highlights a disabled option under the pointer, where ng-primitives does not [nglb-56]', async () => {
		const fixture = await open((host) => host.off.set('Two'));
		await until(fixture, () => expect(lit()).toBe('One'));

		await userEvent.hover(get('Two'));

		await until(fixture, () => expect(lit()).toBe('Two'));
	});
});

describe('ng-primitives listbox › dynamic options', () => {
	it('should preserve the active option when items are appended [nglb-63]', async () => {
		const fixture = await open();
		await press(fixture, '{ArrowDown}{ArrowDown}', 'Three');

		fixture.componentInstance.items.set(['One', 'Two', 'Three', 'Four']);
		await until(fixture, () => expect(find('Four')).not.toBeNull());

		expect(lit()).toBe('Three');
		await press(fixture, '{ArrowDown}', 'Four');
	});

	it('goes back to the first option when options are re-created right after opening, where ng-primitives keeps the active one [nglb-64]', async () => {
		const all = ['Alpha', 'Bravo', 'Charlie', 'Delta'];
		const fixture = await open((host) => host.items.set(all));
		await until(fixture, () => expect(lit()).toBe('Alpha'));

		fixture.componentInstance.items.set(['Charlie']);
		await until(fixture, () => expect(lit()).toBe('Charlie'));
		fixture.componentInstance.items.set(all);
		await until(fixture, () => expect(find('Alpha')).not.toBeNull());

		await until(fixture, () => expect(lit()).toBe('Alpha'));
		await press(fixture, '{ArrowDown}', 'Bravo');
	});

	it('should navigate in DOM order after options around the active one are re-created', async () => {
		const all = ['Alpha', 'Bravo', 'Charlie', 'Delta'];
		const fixture = await open((host) => host.items.set(all));
		await press(fixture, '{ArrowDown}{ArrowDown}', 'Charlie');

		fixture.componentInstance.items.set(['Charlie']);
		await until(fixture, () => expect(find('Alpha')).toBeNull());
		fixture.componentInstance.items.set(all);
		await until(fixture, () => expect(find('Alpha')).not.toBeNull());

		expect(lit()).toBe('Charlie');
		await press(fixture, '{ArrowDown}', 'Delta');
		await press(fixture, '{ArrowUp}', 'Charlie');
		await press(fixture, '{ArrowUp}', 'Bravo');
	});

	it('should move to the first rendered option with Home after options are re-created [nglb-65]', async () => {
		const fixture = await open();
		await press(fixture, '{End}', 'Three');
		fixture.componentInstance.items.set(['Three']);
		await until(fixture, () => expect(find('One')).toBeNull());
		fixture.componentInstance.items.set(['One', 'Two', 'Three']);
		await until(fixture, () => expect(find('One')).not.toBeNull());

		await press(fixture, '{Home}', 'One');
		await press(fixture, '{ArrowDown}', 'Two');
	});

	it('should keep the active option when an earlier option is removed [nglb-66]', async () => {
		const fixture = await open();
		await press(fixture, '{ArrowDown}{ArrowDown}', 'Three');

		fixture.componentInstance.items.set(['Two', 'Three']);
		await until(fixture, () => expect(find('One')).toBeNull());

		expect(lit()).toBe('Three');
		await press(fixture, '{ArrowUp}', 'Two');
	});

	it('should keep the active option when options change while the select is disabled [nglb-67]', async () => {
		const fixture = await open();
		await press(fixture, '{ArrowDown}', 'Two');

		fixture.componentInstance.disabled.set(true);
		await settle(fixture);
		fixture.componentInstance.items.set(['Zero', 'One', 'Two', 'Three']);
		await until(fixture, () => expect(find('Zero')).not.toBeNull());
		fixture.componentInstance.disabled.set(false);
		await settle(fixture);

		expect(lit()).toBe('Two');
	});
});
