import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

const OPTIONS = ['Apple', 'Banana', 'Cherry'];

@Component({
	imports: [BrnSelectImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [multiple]="multiple()" [formControl]="control">
			<button brnSelectTrigger data-testid="trigger">
				<brn-select-value placeholder="Select an option" data-testid="value" />
			</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				@for (name of options; track name) {
					<div brnSelectItem [value]="name" [attr.data-testid]="'option-' + name">{{ name }}</div>
				}
			</div>
		</div>
	`,
})
class ReactiveHost {
	public readonly options = OPTIONS;
	public readonly multiple = signal(false);
	public control = new FormControl<unknown>(null);
}

@Component({
	imports: [BrnSelectImports, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [(ngModel)]="value" (ngModelChange)="changes.push($event)">
			<button brnSelectTrigger data-testid="trigger">
				<brn-select-value placeholder="Select an option" data-testid="value" />
			</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				@for (name of options; track name) {
					<div brnSelectItem [value]="name" [attr.data-testid]="'option-' + name">{{ name }}</div>
				}
			</div>
		</div>
	`,
})
class ModelHost {
	public readonly options = OPTIONS;
	public readonly value = signal<string | null>(null);
	public readonly changes: unknown[] = [];
}

async function render<Host>(host: new () => Host, setup: (instance: Host) => void = () => undefined) {
	const fixture: ComponentFixture<Host> = TestBed.createComponent(host);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function selected(): string[] {
	return Array.from(document.querySelectorAll('[role="option"][aria-selected="true"]')).map((item) =>
		(item.textContent ?? '').trim(),
	);
}

async function open(fixture: ComponentFixture<unknown>): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(get('popup').checkVisibility()).toBe(true);
	});
	await settle(fixture);
}

async function pick(fixture: ComponentFixture<unknown>, name: string): Promise<void> {
	await userEvent.click(get(`option-${name}`));
	await settle(fixture);
}

async function text(fixture: ComponentFixture<unknown>, value: string): Promise<void> {
	await until(fixture, () => {
		expect(get('value').textContent).toBe(value);
	});
}

describe('ng-primitives select-forms.test.ts and listbox-forms.test.ts on the rewrite', () => {
	it('binds with [(ngModel)] two-way [ngsel-33, nglb-8]', async () => {
		const fixture = await render(ModelHost);
		await text(fixture, 'Select an option');

		await open(fixture);
		await pick(fixture, 'Apple');

		await text(fixture, 'Apple');
		expect(fixture.componentInstance.changes).toEqual(['Apple']);
		expect(fixture.componentInstance.value()).toBe('Apple');

		fixture.componentInstance.value.set(null);
		await text(fixture, 'Select an option');
		expect(fixture.componentInstance.changes).toEqual(['Apple']);
	});

	it('reflects initial form control value [ngsel-34, nglb-11]', async () => {
		const fixture = await render(ReactiveHost, (host) => (host.control = new FormControl<unknown>('Apple')));

		await text(fixture, 'Apple');
		expect(fixture.componentInstance.control.value).toBe('Apple');
		await open(fixture);
		expect(selected()).toEqual(['Apple']);
	});

	it('updates form control on user selection and DOM on setValue [ngsel-35, nglb-9, nglb-12, nglb-13]', async () => {
		const fixture = await render(ReactiveHost);
		const { control } = fixture.componentInstance;
		await open(fixture);
		await pick(fixture, 'Banana');
		expect(control.value).toBe('Banana');
		await text(fixture, 'Banana');

		control.setValue('Apple');
		await text(fixture, 'Apple');
		await open(fixture);
		expect(selected()).toEqual(['Apple']);

		control.reset();
		await text(fixture, 'Select an option');
		expect(selected()).toEqual([]);
	});

	it('reflects disabled state from the form control [ngsel-36, ngsel-37, nglb-14, nglb-15]', async () => {
		const fixture = await render(
			ReactiveHost,
			(host) => (host.control = new FormControl<unknown>({ value: null, disabled: true })),
		);
		const trigger = get('trigger');
		const { control } = fixture.componentInstance;
		await until(fixture, () => {
			expect(trigger.hasAttribute('data-disabled')).toBe(true);
		});
		expect(trigger.hasAttribute('disabled')).toBe(true);
		expect(trigger.getAttribute('tabindex')).toBe('-1');
		await userEvent.click(trigger, { force: true });
		await settle(fixture, 50);
		expect(find('popup')?.checkVisibility() ?? false).toBe(false);

		control.enable();
		await until(fixture, () => {
			expect(trigger.hasAttribute('data-disabled')).toBe(false);
		});
		expect(trigger.getAttribute('tabindex')).toBe('0');
		await open(fixture);
		expect(get('option-Apple').getAttribute('aria-disabled')).not.toBe('true');

		control.disable();
		await until(fixture, () => {
			expect(get('option-Apple').getAttribute('aria-disabled')).toBe('true');
		});
		expect(get('option-Apple').hasAttribute('data-disabled')).toBe(true);
		await userEvent.click(get('option-Apple'), { force: true });
		await settle(fixture);
		expect(control.value).toBe(null);
	});

	it('does not loop writeValue back through onChange (regression) [ngsel-38, nglb-17]', async () => {
		const fixture = await render(ReactiveHost);
		const seen: unknown[] = [];
		fixture.componentInstance.control.valueChanges.subscribe((value) => seen.push(value));

		fixture.componentInstance.control.setValue('Apple');
		await text(fixture, 'Apple');

		expect(seen).toEqual(['Apple']);
	});

	it('supports multiple selection bound to a FormControl<string[]> [ngsel-39, nglb-10]', async () => {
		const fixture = await render(ReactiveHost, (host) => {
			host.multiple.set(true);
			host.control = new FormControl<unknown>([]);
		});
		await open(fixture);

		await pick(fixture, 'Apple');
		await pick(fixture, 'Cherry');

		expect(fixture.componentInstance.control.value).toEqual(['Apple', 'Cherry']);
		await text(fixture, 'Apple, Cherry');
	});

	it('marks the control as touched on blur [ngsel-40]', async () => {
		const fixture = await render(ReactiveHost);
		expect(fixture.componentInstance.control.touched).toBe(false);
		await open(fixture);

		await userEvent.click(document.body, { position: { x: 5, y: 500 }, force: true });

		await until(fixture, () => {
			expect(fixture.componentInstance.control.touched).toBe(true);
		});
	});
});
