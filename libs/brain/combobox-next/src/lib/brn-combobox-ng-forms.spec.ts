import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

const OPTIONS = ['Apple', 'Banana', 'Cherry', 'Dragon Fruit', 'Elderberry'];

@Component({
	imports: [BrnComboboxImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox data-testid="combobox" [formControl]="control">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="button">Toggle</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (option of options; track option) {
						<div brnComboboxItem [value]="option" [attr.data-testid]="option">{{ option }}</div>
					}
				</div>
			</div>
		</div>
		<button type="button" data-testid="outside">outside</button>
	`,
})
class ReactiveHost {
	public readonly options = OPTIONS;
	public control = new FormControl<string | null | undefined>(null);
}

@Component({
	imports: [BrnComboboxImports, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [(ngModel)]="value" (ngModelChange)="changes.push($event)">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="button">Toggle</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (option of options; track option) {
						<div brnComboboxItem [value]="option" [attr.data-testid]="option">{{ option }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ModelHost {
	public readonly options = OPTIONS;
	public readonly value = signal<string | undefined>(undefined);
	public readonly changes: unknown[] = [];
}

describe('combobox-forms.test.ts on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function reactive(value: string | null | undefined): Promise<ReactiveHost> {
		const created = TestBed.createComponent(ReactiveHost);
		fixture = created;
		created.componentInstance.control = new FormControl<string | null | undefined>(value);
		await settle(fixture);
		return created.componentInstance;
	}

	async function withNgModel(value: string | undefined): Promise<ModelHost> {
		const created = TestBed.createComponent(ModelHost);
		fixture = created;
		created.componentInstance.value.set(value);
		await settle(fixture);
		return created.componentInstance;
	}

	async function pick(option: string): Promise<void> {
		await userEvent.click(get('button'));
		await until(fixture, () => {
			expect(get(option)).not.toBeNull();
		});
		await userEvent.click(get(option));
		await settle(fixture);
	}

	it('reflects the initial [(ngModel)] value [ngcbx-84]', async () => {
		await withNgModel('Banana');
		expect(input().value).toBe('Banana');
	});

	it('binds with [(ngModel)] two-way on selection [ngcbx-85]', async () => {
		const host = await withNgModel(undefined);
		await pick('Apple');
		expect(input().value).toBe('Apple');
		expect(host.changes).toContain('Apple');
		host.changes.length = 0;
		host.value.set('Cherry');
		await settle(fixture);
		expect(input().value).toBe('Cherry');
		expect(host.changes).toEqual([]);
	});

	it('reflects the initial form control value [ngcbx-86]', async () => {
		const host = await reactive('Cherry');
		expect(input().value).toBe('Cherry');
		expect(host.control.value).toBe('Cherry');
	});

	it('updates the form control on selection and the DOM on setValue [ngcbx-87]', async () => {
		const host = await reactive(undefined);
		await pick('Banana');
		expect(host.control.value).toBe('Banana');
		host.control.setValue('Dragon Fruit');
		await settle(fixture);
		expect(input().value).toBe('Dragon Fruit');
	});

	it('reflects the disabled state from the form control [ngcbx-88]', async () => {
		const host = await reactive('Apple');
		expect(get('combobox').hasAttribute('data-disabled')).toBe(false);
		expect(input().disabled).toBe(false);
		host.control.disable();
		await settle(fixture);
		expect(get('combobox').getAttribute('data-disabled')).toBe('');
		expect(input().disabled).toBe(true);
	});

	it('marks the control as touched on blur [ngcbx-89]', async () => {
		const host = await reactive('Apple');
		expect(host.control.touched).toBe(false);
		input().focus();
		get('outside').focus();
		await settle(fixture);
		expect(host.control.touched).toBe(true);
	});

	it('clears the value when the control is reset [ngcbx-90]', async () => {
		const host = await reactive('Apple');
		expect(input().value).toBe('Apple');
		host.control.reset();
		await settle(fixture);
		expect(host.control.value).toBeNull();
		expect(input().value).toBe('');
	});

	it('clears the form control when the input is emptied then closed [ngcbx-91]', async () => {
		const host = await reactive('Apple');
		expect(input().value).toBe('Apple');
		await userEvent.click(get('button'));
		await userEvent.clear(input());
		await userEvent.click(get('outside'));
		await settle(fixture);
		expect(input().value).toBe('');
		expect(host.control.value).toBeFalsy();
	});

	it('does not mark the control dirty when opened and closed without a change [ngcbx-92]', async () => {
		const host = await reactive(null);
		const changes: unknown[] = [];
		host.control.valueChanges.subscribe((value) => changes.push(value));
		await userEvent.click(get('button'));
		await userEvent.click(get('outside'));
		await settle(fixture);
		expect(changes).toEqual([]);
		expect(host.control.dirty).toBe(false);
		expect(host.control.value).toBeNull();
	});

	it('does not loop writeValue back through onChange (regression) [ngcbx-93]', async () => {
		const host = await reactive(undefined);
		const changes: unknown[] = [];
		host.control.valueChanges.subscribe((value) => changes.push(value));
		host.control.setValue('Banana');
		await settle(fixture);
		expect(changes).toEqual(['Banana']);
	});
});
