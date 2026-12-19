import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

const OPTIONS = ['Apple', 'Banana', 'Cherry'];

@Component({
	imports: [BrnSelectImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [formField]="f.fruit">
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
class SignalHost {
	public readonly options = OPTIONS;
	public readonly isDisabled = signal(false);
	public readonly isRequired = signal(false);
	public readonly model = signal({ fruit: '' });
	public readonly f = form(this.model, (path) => {
		disabled(path.fruit, () => this.isDisabled());
		required(path.fruit, { when: () => this.isRequired() });
	});
}

@Component({
	imports: [BrnSelectImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple [formField]="f.fruits">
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
class SignalMultipleHost {
	public readonly options = OPTIONS;
	public readonly model = signal<{ fruits: string[] }>({ fruits: [] });
	public readonly f = form(this.model);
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

describe('ng-primitives select-signal-forms.test.ts and listbox-signal-forms.test.ts on the rewrite', () => {
	it('reflects the initial field value [ngsel-160, nglb-86]', async () => {
		const fixture = await render(SignalHost, (host) => host.model.set({ fruit: 'Apple' }));

		await text(fixture, 'Apple');
		expect(fixture.componentInstance.f.fruit().value()).toBe('Apple');
		await open(fixture);
		expect(selected()).toEqual(['Apple']);
	});

	it('updates the model on user selection and the DOM on a model change [ngsel-161, nglb-87, nglb-89, nglb-90, old-sel-25, old-sel-26]', async () => {
		const fixture = await render(SignalHost);
		expect(get('value').textContent).toBe('Select an option');
		expect(get('value').getAttribute('data-placeholder')).toBe('');
		await open(fixture);
		await pick(fixture, 'Banana');
		expect(fixture.componentInstance.model().fruit).toBe('Banana');
		await text(fixture, 'Banana');
		expect(get('value').getAttribute('data-placeholder')).toBe(null);

		fixture.componentInstance.model.set({ fruit: 'Apple' });
		await text(fixture, 'Apple');
		await open(fixture);
		expect(selected()).toEqual(['Apple']);

		fixture.componentInstance.model.set({ fruit: '' });
		await text(fixture, 'Select an option');
		expect(selected()).toEqual([]);
	});

	it('reflects the disabled state from the field [ngsel-162, nglb-91, nglb-92]', async () => {
		const fixture = await render(SignalHost);
		const trigger = get('trigger');
		expect(trigger.hasAttribute('data-disabled')).toBe(false);

		fixture.componentInstance.isDisabled.set(true);
		await until(fixture, () => {
			expect(trigger.hasAttribute('data-disabled')).toBe(true);
		});
		expect(trigger.hasAttribute('disabled')).toBe(true);
		await userEvent.click(trigger, { force: true });
		await settle(fixture, 50);
		expect(find('popup')?.checkVisibility() ?? false).toBe(false);
		expect(fixture.componentInstance.model().fruit).toBe('');

		fixture.componentInstance.isDisabled.set(false);
		await until(fixture, () => {
			expect(trigger.hasAttribute('data-disabled')).toBe(false);
		});
	});

	it('supports multiple selection bound to a string[] field [ngsel-163, nglb-88]', async () => {
		const fixture = await render(SignalMultipleHost);
		await open(fixture);

		await pick(fixture, 'Apple');
		await pick(fixture, 'Cherry');

		expect(fixture.componentInstance.model().fruits).toEqual(['Apple', 'Cherry']);
		await text(fixture, 'Apple, Cherry');
	});

	it('marks the field as touched on blur [ngsel-164]', async () => {
		const fixture = await render(SignalHost);
		expect(fixture.componentInstance.f.fruit().touched()).toBe(false);
		await open(fixture);

		await userEvent.click(document.body, { position: { x: 5, y: 500 }, force: true });

		await until(fixture, () => {
			expect(fixture.componentInstance.f.fruit().touched()).toBe(true);
		});
	});

	it('reports validation errors from the field [ngsel-165, nglb-94]', async () => {
		const fixture = await render(SignalHost, (host) => host.isRequired.set(true));
		const field = fixture.componentInstance.f.fruit;
		expect(field().invalid()).toBe(true);
		expect(field().errors()[0]?.kind).toBe('required');

		await open(fixture);
		await pick(fixture, 'Banana');

		expect(field().valid()).toBe(true);
	});
});
