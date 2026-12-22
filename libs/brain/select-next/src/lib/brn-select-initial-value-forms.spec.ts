import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [alignItemWithTrigger]="false" [(ngModel)]="model">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of items(); track item) {
					<div brnSelectItem [value]="item" [attr.data-testid]="'item-' + item">{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class NgModelHost {
	public readonly model = signal<string | null>(null);
	public readonly items = signal(['a', 'b', 'c', 'd']);
}

@Component({
	imports: [BrnSelectImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [alignItemWithTrigger]="false" [formControl]="control">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of items(); track item) {
					<div brnSelectItem [value]="item" [attr.data-testid]="'item-' + item">{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class ReactiveHost {
	public readonly control = new FormControl<string | null>('b');
	public readonly items = signal(['a', 'b', 'c', 'd']);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [alignItemWithTrigger]="false" [value]="value()" (valueChange)="changes.push($event)">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of items(); track item) {
					<div brnSelectItem [value]="item" [attr.data-testid]="'item-' + item">{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class ControlledHost {
	public readonly value = signal<string | null>('b');
	public readonly changes: unknown[] = [];
	public readonly items = signal(['a', 'b', 'c', 'd']);
}

type Host = NgModelHost | ReactiveHost | ControlledHost;

describe('select-next: the initial value a form writes', () => {
	let fixture: ComponentFixture<Host>;

	function valueOf(): string | null {
		const host = fixture.componentInstance;
		if (host instanceof ControlledHost) return host.value();
		return host instanceof NgModelHost ? host.model() : host.control.value;
	}

	async function render<T extends Host>(type: new () => T, setup: (host: T) => void = () => undefined): Promise<T> {
		const created = TestBed.createComponent(type);
		fixture = created;
		setup(created.componentInstance);
		await settle(fixture);
		await settle(fixture);
		return created.componentInstance;
	}

	async function openOn(item: string): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find(`item-${item}`)?.checkVisibility()).toBe(true));
	}

	async function pick(item: string): Promise<void> {
		await openOn(item);
		await userEvent.click(get(`item-${item}`));
		await until(fixture, () => expect(valueOf()).toBe(item));
	}

	async function removeWhileOpen(item: string): Promise<void> {
		await openOn(item);
		fixture.componentInstance.items.update((items) => items.filter((other) => other !== item));
		await settle(fixture);
		await settle(fixture);
	}

	async function expectFallback(value: string | null): Promise<void> {
		await until(fixture, () => expect(valueOf()).toBe(value));
		expect(get('trigger').textContent?.trim()).toBe(value ?? '');
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('falls back to the value ngModel wrote first when the selected item is removed', async () => {
		await render(NgModelHost, (host) => host.model.set('b'));
		expect(get('trigger').textContent?.trim()).toBe('b');

		await pick('c');
		await removeWhileOpen('c');

		await expectFallback('b');
	});

	it('falls back to null when ngModel first wrote null, after later picks', async () => {
		await render(NgModelHost);

		await pick('c');
		await pick('d');
		await removeWhileOpen('d');

		await expectFallback(null);
	});

	it('falls back to the value a reactive form control holds when it binds', async () => {
		await render(ReactiveHost);

		await pick('c');
		await removeWhileOpen('c');

		await expectFallback('b');
	});

	it('keeps the initial value when the form writes after the first pick', async () => {
		const host = await render(NgModelHost, (created) => created.model.set('b'));
		await pick('c');

		host.model.set('d');
		await settle(fixture);
		await until(fixture, () => expect(get('trigger').textContent?.trim()).toBe('d'));
		await removeWhileOpen('d');

		await expectFallback('b');
	});

	it('differs from Base UI: a form write before the first pick becomes the initial value (Base UI keeps its mount value, SelectRoot.tsx:148)', async () => {
		const host = await render(NgModelHost, (created) => created.model.set('b'));
		host.model.set('a');
		await settle(fixture);
		await until(fixture, () => expect(get('trigger').textContent?.trim()).toBe('a'));

		await pick('c');
		await removeWhileOpen('c');

		await expectFallback('a');
	});

	it('takes the value of reset() as the initial value before the first pick', async () => {
		const host = await render(ReactiveHost);
		host.control.reset();
		await settle(fixture);

		await pick('d');
		await removeWhileOpen('d');

		await expectFallback(null);
	});

	it('keeps the initial value when reset() comes after the first pick', async () => {
		const host = await render(ReactiveHost);
		await pick('c');
		host.control.reset();
		await settle(fixture);

		await pick('d');
		await removeWhileOpen('d');

		await expectFallback('b');
	});

	it('without a form, falls back to the value held after the first render when the value changes without a pick', async () => {
		const host = await render(ControlledHost);
		host.value.set('c');
		await settle(fixture);
		await until(fixture, () => expect(get('trigger').textContent?.trim()).toBe('c'));

		await removeWhileOpen('c');

		await until(fixture, () => expect(host.changes).toEqual(['b']));
	});
});
