import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnCheckboxImports } from '@spartan-ng/brain/checkbox-next';
import { BrnFormControlMembersRegistry } from '@spartan-ng/brain/form-control-next';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { settle } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, BrnCheckboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox name="fruit" required>
			<input brnComboboxInput />
			@if (nested()) {
				<brn-checkbox required />
			}
		</div>
	`,
})
class NestedCheckboxHost {
	public readonly nested = signal(true);
}

describe('BrnCombobox hidden input beside a nested form control', () => {
	let fixture: ComponentFixture<NestedCheckboxHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('stays the member of its own root while a checkbox inside it comes and goes', async () => {
		fixture = TestBed.createComponent(NestedCheckboxHost);
		await settle(fixture);
		const root = fixture.debugElement.children[0];
		if (root === undefined) throw new Error('no root element');
		const registry = root.injector.get(BrnFormControlMembersRegistry);
		const own = document.querySelector<HTMLInputElement>('input[aria-hidden][name="fruit"]');
		expect(own).not.toBeNull();
		expect(document.querySelectorAll('input[aria-hidden][type="checkbox"]')).toHaveLength(1);
		expect(registry.input()).toBe(own);
		fixture.componentInstance.nested.set(false);
		await settle(fixture);
		expect(registry.input()).toBe(own);
	});
});
