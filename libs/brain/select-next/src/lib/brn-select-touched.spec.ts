import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

const OPTIONS = ['Apple', 'Banana'];

@Component({
	imports: [BrnSelectImports, BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			<div brnSelect [formControl]="control" (touched)="touches.push('touched')">
				<button brnSelectTrigger data-testid="trigger">
					<brn-select-value placeholder="Select an option" data-testid="value" />
				</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					@for (name of options; track name) {
						<div brnSelectItem [value]="name" [attr.data-testid]="'option-' + name">{{ name }}</div>
					}
				</div>
			</div>
		</div>
		<button type="button" data-testid="outside">Outside</button>
	`,
})
class ReactiveHost {
	public readonly options = OPTIONS;
	public readonly control = new FormControl<unknown>(null, Validators.required);
	public readonly touches: string[] = [];
}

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
	public readonly model = signal({ fruit: '' });
	public readonly f = form(this.model);
}

async function render<Host>(host: new () => Host): Promise<ComponentFixture<Host>> {
	const fixture = TestBed.createComponent(host);
	await settle(fixture);
	return fixture;
}

async function openWithFocusInPopup(fixture: ComponentFixture<unknown>): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(get('popup').checkVisibility()).toBe(true);
		expect(get('popup').contains(document.activeElement)).toBe(true);
	});
	await settle(fixture);
}

async function closed(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
	});
	await settle(fixture);
}

async function pressOutside(fixture: ComponentFixture<unknown>): Promise<void> {
	await userEvent.click(document.body, { position: { x: 5, y: 500 }, force: true });
	await closed(fixture);
}

describe('a select marks its form control touched', () => {
	it('does not mark as touched when focus moves into the popup [sel-275]', async () => {
		const fixture = await render(ReactiveHost);
		const { control, touches } = fixture.componentInstance;

		get('trigger').focus();
		await openWithFocusInPopup(fixture);

		expect(control.touched).toBe(false);
		expect(touches).toEqual([]);
		expect(get('field').getAttribute('data-focused')).toBe('');
		expect(get('field').hasAttribute('data-touched')).toBe(false);
		expect(get('trigger').hasAttribute('aria-invalid')).toBe(false);
	});

	it('marks the control as touched on blur [ngsel-40]', async () => {
		const fixture = await render(ReactiveHost);
		const { control, touches } = fixture.componentInstance;
		expect(control.touched).toBe(false);

		await openWithFocusInPopup(fixture);
		expect(control.touched).toBe(false);
		await pressOutside(fixture);

		expect(control.touched).toBe(true);
		expect(touches).toEqual(['touched']);
		expect(get('field').getAttribute('data-touched')).toBe('');
	});

	it('validates when the popup is blurred [sel-276]', async () => {
		const fixture = await render(ReactiveHost);

		get('trigger').focus();
		await openWithFocusInPopup(fixture);
		expect(get('trigger').hasAttribute('aria-invalid')).toBe(false);
		await pressOutside(fixture);

		await until(fixture, () => {
			expect(get('field').getAttribute('data-touched')).toBe('');
		});
		expect(get('field').getAttribute('data-invalid')).toBe('');
		expect(get('trigger').getAttribute('aria-invalid')).toBe('true');
	});

	it('marks the field as touched on blur [ngsel-164]', async () => {
		const fixture = await render(SignalHost);
		const field = fixture.componentInstance.f.fruit;
		expect(field().touched()).toBe(false);

		await openWithFocusInPopup(fixture);
		expect(field().touched()).toBe(false);
		await pressOutside(fixture);

		await until(fixture, () => {
			expect(field().touched()).toBe(true);
		});
	});

	it('is touched when focus leaves the closed trigger, and not by opening it', async () => {
		const fixture = await render(ReactiveHost);
		const { control, touches } = fixture.componentInstance;

		get('trigger').focus();
		await settle(fixture);
		expect(control.touched).toBe(false);
		await userEvent.tab();
		await until(fixture, () => {
			expect(document.activeElement).toBe(get('outside'));
		});

		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		expect(control.touched).toBe(true);
		expect(touches).toEqual(['touched']);
		expect(get('field').getAttribute('data-touched')).toBe('');
		expect(get('field').hasAttribute('data-focused')).toBe(false);
	});

	it.each([
		['picking an item', async () => userEvent.click(get('option-Banana'))],
		['Escape', async () => userEvent.keyboard('{Escape}')],
	])('stays untouched when the popup closes by %s, until focus leaves the trigger', async (_name, close) => {
		const fixture = await render(ReactiveHost);
		const { control, touches } = fixture.componentInstance;

		await openWithFocusInPopup(fixture);
		await close();
		await closed(fixture);
		await until(fixture, () => {
			expect(document.activeElement).toBe(get('trigger'));
		});

		expect(control.touched).toBe(false);
		expect(touches).toEqual([]);
		expect(get('field').getAttribute('data-focused')).toBe('');

		await userEvent.tab();
		await until(fixture, () => {
			expect(control.touched).toBe(true);
		});
		expect(touches).toEqual(['touched']);
	});
});
