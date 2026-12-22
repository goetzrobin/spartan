import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [hiddenInputFocusable]="focusable()">
			<button brnSelectTrigger data-testid="trigger">Fruit</button>
		</div>
	`,
})
class FocusableHost {
	public readonly focusable = signal<boolean | null | undefined>(true);
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect hiddenInputFocusable>
			<button brnSelectTrigger data-testid="trigger">Fruit</button>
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

	it('stays focusable through inputRef [sel-509]', async () => {
		fixture = TestBed.createComponent(FocusableHost);
		await settle(fixture);
		const focusTarget = get('trigger');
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
