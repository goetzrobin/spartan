import { ChangeDetectionStrategy, Component, type WritableSignal, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrnFormControl } from '@spartan-ng/brain/form-control-next';
import { userEvent } from 'vitest/browser';
import { BrnSelect, BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form>
			<div brnSelect name="fruit" [alignItemWithTrigger]="false" [(ngModel)]="model">
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
				<div brnSelectPopup *brnSelectPortal>
					@for (item of items(); track item) {
						<div brnSelectItem [value]="item" [attr.data-testid]="'item-' + item">{{ item }}</div>
					}
				</div>
			</div>
		</form>
	`,
})
class FormHost {
	public readonly model = signal<string | null>('b');
	public readonly items = signal(['a', 'b', 'c', 'd']);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [alignItemWithTrigger]="false" defaultValue="b">
			@if (ready()) {
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			}
		</div>
	`,
})
class LateTriggerHost {
	public readonly ready = signal(false);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [multiple]="false" [disabled]="false" [value]="'b'">
			@if (ready()) {
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			}
		</div>
	`,
})
class LateControlledTriggerHost {
	public readonly ready = signal(false);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span data-testid="aligned">{{ select.aligned() }}</span>
		<div brnSelect #select="brnSelect" defaultValue="b">
			@if (ready()) {
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			}
		</div>
	`,
})
class LateTriggerReadHost {
	public readonly ready = signal(false);
}

@Component({
	imports: [BrnSelectImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [formControl]="control">
			@if (ready()) {
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			}
		</div>
	`,
})
class LateFormTriggerHost {
	public readonly control = new FormControl('b');
	public readonly ready = signal(false);
}

@Component({
	imports: [BrnSelectImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [alignItemWithTrigger]="false" [multiple]="multiple()" [formControl]="control">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of items(); track item) {
					<div brnSelectItem [value]="item" [attr.data-testid]="'item-' + item">{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class ModeHost {
	public readonly control = new FormControl<unknown>([]);
	public readonly multiple = signal(true);
	public readonly items = signal(['a', 'b', 'c', 'd']);
}

@Component({
	imports: [BrnSelectImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [alignItemWithTrigger]="false" [formControl]="control" [value]="value()">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of items(); track item) {
					<div brnSelectItem [value]="item" [attr.data-testid]="'item-' + item">{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class SecondWriterHost {
	public readonly control = new FormControl<unknown>('b');
	public readonly value = signal<string | undefined>(undefined);
	public readonly items = signal(['a', 'b', 'c', 'd']);
	public readonly select = viewChild.required(BrnSelect, { read: BrnFormControl });
}

describe('select-next: a form or a trigger that arrives after the first render', () => {
	it('falls back to the value ngModel wrote inside a form element', async () => {
		const fixture: ComponentFixture<FormHost> = TestBed.createComponent(FormHost);
		await settle(fixture);
		await settle(fixture);
		await until(fixture, () => expect(get('trigger').textContent?.trim()).toBe('b'));

		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('item-c')?.checkVisibility()).toBe(true));
		await userEvent.click(get('item-c'));
		await until(fixture, () => expect(fixture.componentInstance.model()).toBe('c'));
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('item-c')?.checkVisibility()).toBe(true));
		fixture.componentInstance.items.set(['a', 'b', 'd']);
		await settle(fixture);
		await settle(fixture);

		await until(fixture, () => expect(fixture.componentInstance.model()).toBe('b'));
		fixture.destroy();
	});

	it('falls back to the value a form wrote right before the select became single', async () => {
		const fixture = TestBed.createComponent(ModeHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		host.control.setValue('b');
		host.multiple.set(false);
		await settle(fixture);
		await until(fixture, () => expect(get('trigger').textContent?.trim()).toBe('b'));

		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('item-c')?.checkVisibility()).toBe(true));
		await userEvent.click(get('item-c'));
		await until(fixture, () => expect(host.control.value).toBe('c'));
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('item-c')?.checkVisibility()).toBe(true));
		host.items.set(['a', 'b', 'd']);
		await settle(fixture);
		await settle(fixture);

		await until(fixture, () => expect(host.control.value).toBe('b'));
		fixture.destroy();
	});

	it.each([
		['a [value] binding', (host: SecondWriterHost) => host.value.set('a')],
		['setValue()', (host: SecondWriterHost) => host.select().setValue('a')],
	] as const)(
		'differs from Base UI: after a form wrote, %s before the first pick replaces the initial value too (Base UI keeps its mount value, SelectRoot.tsx:148)',
		async (_, write) => {
			const fixture = TestBed.createComponent(SecondWriterHost);
			const host = fixture.componentInstance;
			await settle(fixture);
			expect(get('trigger').textContent?.trim()).toBe('b');
			write(host);
			await settle(fixture);
			await until(fixture, () => expect(get('trigger').textContent?.trim()).toBe('a'));
			host.value.set(undefined);
			await settle(fixture);

			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(find('item-c')?.checkVisibility()).toBe(true));
			await userEvent.click(get('item-c'));
			await until(fixture, () => expect(host.control.value).toBe('c'));
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(find('item-c')?.checkVisibility()).toBe(true));
			host.items.set(['a', 'b', 'd']);
			await settle(fixture);
			await settle(fixture);

			await until(fixture, () => expect(host.control.value).toBe('a'));
			fixture.destroy();
		},
	);

	it.each([
		['an uncontrolled', LateTriggerHost],
		['a controlled', LateControlledTriggerHost],
		['a form-bound', LateFormTriggerHost],
		['an already read', LateTriggerReadHost],
	])('%s select renders without parts and takes a trigger that comes later', async (_, host) => {
		const fixture: ComponentFixture<{ readonly ready: WritableSignal<boolean> }> = TestBed.createComponent<{
			readonly ready: WritableSignal<boolean>;
		}>(host);
		await settle(fixture);
		fixture.componentInstance.ready.set(true);
		await settle(fixture);

		await until(fixture, () => expect(get('trigger').textContent?.trim()).toBe('b'));
		fixture.destroy();
	});
});
