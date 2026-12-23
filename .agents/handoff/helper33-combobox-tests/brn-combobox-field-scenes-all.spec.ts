import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnCombobox, BrnComboboxImports } from '../index';
import { find, get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" [validate]="validate">
			<span brnFieldLabel data-testid="label" [nativeLabel]="false">Search</span>
			<div brnCombobox [multiple]="multiple()" [defaultValue]="initial()" [defaultOpen]="open()">
				<button brnComboboxTrigger id="x-id" data-testid="trigger">Open</button>
				<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
					@if (withInput()) {
						<input brnComboboxInput data-testid="input" />
					}
					<div brnComboboxList>
						<div brnComboboxItem value="a">a</div>
						<div brnComboboxItem value="b">b</div>
					</div>
				</div>
			</div>
		</div>
		<button type="button" data-testid="outside">Outside</button>
	`,
})
class FieldHost {
	public readonly multiple = signal(false);
	public readonly initial = signal<unknown>(undefined);
	public readonly open = signal(false);
	public readonly withInput = signal(true);
	public readonly validated: unknown[] = [];
	public readonly validate = (value: unknown): string => {
		this.validated.push(value);
		return 'error';
	};
}

interface User {
	readonly id: number;
	readonly name: string;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			#combobox="brnCombobox"
			[value]="{ id: 2, name: 'Bob' }"
			[itemToStringLabel]="nameOf"
			[isItemEqualToValue]="sameId"
			defaultOpen
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (user of users; track user.id) {
						<div brnComboboxItem [value]="user">{{ user.name }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ObjectHost {
	public readonly combobox = viewChild.required(BrnCombobox);
	public readonly users: readonly User[] = [
		{ id: 1, name: 'Alice' },
		{ id: 2, name: 'Bob' },
	];
	public readonly nameOf = (user: User) => user.name;
	public readonly sameId = (item: User, value: User) => item.id === value.id;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [autoHighlight]="true" [defaultValue]="initial()" [defaultOpen]="open()">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					@for (item of ['apple', 'banana', 'cherry']; track item) {
						<div brnComboboxItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class PlainHost {
	public readonly initial = signal<string | null>(null);
	public readonly open = signal(false);
}

function option(name: string): HTMLElement {
	const found = visibleOptions().find((element) => element.textContent.trim() === name);
	if (found === undefined) throw new Error(`no visible option "${name}"`);
	return found;
}

function pressWithScreenReader(element: HTMLElement): void {
	const init = { bubbles: true, cancelable: true, composed: true, pointerType: 'mouse' };
	element.dispatchEvent(new PointerEvent('pointerdown', { ...init, width: 1, height: 1, pressure: 0, buttons: 0 }));
	element.dispatchEvent(new PointerEvent('click', { ...init, detail: 0 }));
}

describe('ComboboxRoot.test.tsx › Field scenes on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function field(setup: (host: FieldHost) => void = () => undefined): Promise<FieldHost> {
		const created = TestBed.createComponent(FieldHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return created.componentInstance;
	}

	it('Field.Label links to Combobox.Trigger when input is inside popup and trigger has an explicit id [cbx-590]', async () => {
		await field();
		expect(get('trigger').getAttribute('aria-labelledby')).toBe(get('label').id);
		expect(get('trigger').id).toBe('x-id');
	});

	it('keeps [data-dirty] when the same values are reselected in a different order [cbx-598]', async () => {
		await field((host) => {
			host.multiple.set(true);
			host.initial.set(['a', 'b']);
			host.open.set(true);
		});
		expect(get('trigger').hasAttribute('data-dirty')).toBe(false);
		await userEvent.click(option('a'));
		await until(fixture, () => {
			expect(get('trigger').hasAttribute('data-dirty')).toBe(true);
		});
		await userEvent.click(option('a'));
		await settle(fixture);
		expect(option('a').getAttribute('aria-selected')).toBe('true');
		expect(get('trigger').hasAttribute('data-dirty')).toBe(true);
	});

	it.each([true, false])('does not mark as touched when focus moves into the popup [cbx-606]', async (withInput) => {
		const host = await field((setup) => setup.withInput.set(withInput));
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(get('popup').contains(document.activeElement)).toBe(true);
		});
		expect(host.validated).toEqual([]);
		expect(get('trigger').hasAttribute('data-focused')).toBe(true);
		expect(get('trigger').hasAttribute('data-touched')).toBe(false);
		expect(get('trigger').hasAttribute('aria-invalid')).toBe(false);
	});

	it.each([true, false])('validates when the popup is blurred [cbx-607]', async (withInput) => {
		const host = await field((setup) => setup.withInput.set(withInput));
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(get('popup').contains(document.activeElement)).toBe(true);
		});
		expect(host.validated).toEqual([]);
		await userEvent.tab();
		expect(document.activeElement).toBe(get('outside'));
		await until(fixture, () => {
			expect(host.validated).toHaveLength(1);
			expect(get('trigger').hasAttribute('data-touched')).toBe(true);
		});
		expect(get('trigger').hasAttribute('data-focused')).toBe(false);
		expect(get('trigger').getAttribute('aria-invalid')).toBe('true');
	});

	it('matches object values using the provided comparator [cbx-620]', async () => {
		const created = TestBed.createComponent(ObjectHost);
		fixture = created;
		await settle(created);
		expect(input().value).toBe('Bob');
		expect(option('Bob').getAttribute('aria-selected')).toBe('true');
		expect(option('Alice').getAttribute('aria-selected')).toBe('false');
	});

	it('shows the selected item as selected on initial open (no active highlight) [cbx-522]', async () => {
		const created = TestBed.createComponent(PlainHost);
		fixture = created;
		created.componentInstance.initial.set('banana');
		created.componentInstance.open.set(true);
		await settle(created);
		expect(option('banana').getAttribute('aria-selected')).toBe('true');
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
	});

	it('mounts the popup on the first render [cbx-553]', () => {
		const created = TestBed.createComponent(PlainHost);
		fixture = created;
		created.componentInstance.open.set(true);
		created.detectChanges();
		expect(find('popup')).not.toBeNull();
	});

	it('keeps focus on the input after a screen reader press [cbx-690]', async () => {
		fixture = TestBed.createComponent(PlainHost);
		await settle(fixture);
		pressWithScreenReader(get('trigger'));
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(3);
			expect(document.activeElement).toBe(input());
		});
	});
});
