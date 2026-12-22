import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [hiddenInputFocusable]="focusable()">
			<input brnComboboxInput data-testid="input" />
		</div>
	`,
})
class FocusableHost {
	public readonly focusable = signal<boolean | null | undefined>(true);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox hiddenInputFocusable>
			<input brnComboboxInput data-testid="input" />
		</div>
	`,
})
class FocusableAttributeHost {}

function hiddenInput(): HTMLInputElement {
	const element = document.querySelector<HTMLInputElement>('input[aria-hidden]');
	if (element === null) throw new Error('no hidden input');
	return element;
}

describe('hiddenInputTypeTests on the rewrite: hiddenInputFocusable', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('stays focusable through inputRef [cbx-833]', async () => {
		fixture = TestBed.createComponent(FocusableHost);
		await settle(fixture);
		const focusTarget = get('input');
		expect(document.activeElement).not.toBe(focusTarget);
		hiddenInput().focus();
		await until(fixture, () => {
			expect(document.activeElement).toBe(focusTarget);
		});
	});

	it('is on as a bare attribute', async () => {
		fixture = TestBed.createComponent(FocusableAttributeHost);
		await settle(fixture);
		expect(hiddenInput().hasAttribute('type')).toBe(false);
	});

	it.each([false, null, undefined])('is off when set to %s', async (focusable) => {
		const created = TestBed.createComponent(FocusableHost);
		fixture = created;
		created.componentInstance.focusable.set(focusable);
		await settle(fixture);
		expect(hiddenInput().getAttribute('type')).toBe('hidden');
	});
});
