import { ChangeDetectionStrategy, Component, Directive, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { describe, expect, it } from 'vitest';
import {
	BRN_CHECKED_CONTROL,
	BrnFormControl,
	BrnFormControlInput,
	BrnFormControlMembersRegistry,
	provideBrnFormControl,
	provideBrnFormControlMembers,
} from '../index';

@Directive({
	selector: '[brnTestOuterControl]',
	providers: [
		provideBrnFormControl<boolean>({ idPrefix: 'outer-', equalProposal: 'refused', ...BRN_CHECKED_CONTROL }),
		provideBrnFormControlMembers(() => ({ formValue: () => null, focusTarget: () => null })),
	],
	hostDirectives: [{ directive: BrnFormControl, inputs: ['name', 'required'] }],
})
class OuterControl {}

@Component({
	imports: [OuterControl, BrnFormControlInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestOuterControl [name]="name()" [required]="required()">
			<input
				brnFormControlInput
				hiddenValue
				[focusable]="focusable()"
				[autoComplete]="autoComplete()"
				data-testid="hidden"
			/>
		</div>
	`,
})
class HiddenValueHost {
	public readonly name = signal<string | undefined>(undefined);
	public readonly required = signal(false);
	public readonly focusable = signal(false);
	public readonly autoComplete = signal<string | undefined>(undefined);
}

@Component({
	imports: [BrnFormControl, BrnFormControlInput, BrnFieldImports],
	providers: [
		provideBrnFormControl<boolean>({ idPrefix: 'hidden-field-', equalProposal: 'refused', ...BRN_CHECKED_CONTROL }),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<div brnFormControl>
				<input brnFormControlInput hiddenValue data-testid="hidden" />
			</div>
		</div>
	`,
})
class InFieldHost {}

@Component({
	imports: [BrnFormControl, BrnFormControlInput],
	providers: [
		provideBrnFormControl<boolean>({ idPrefix: 'native-', equalProposal: 'refused', ...BRN_CHECKED_CONTROL }),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnFormControl name="terms">
			<input brnFormControlInput type="checkbox" data-testid="hidden" />
		</div>
	`,
})
class NativeHost {}

@Component({
	imports: [BrnFormControl, BrnFormControlInput],
	providers: [
		provideBrnFormControl<boolean>({ idPrefix: 'elsewhere-', equalProposal: 'refused', ...BRN_CHECKED_CONTROL }),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnFormControl required>
			<input brnFormControlInput hiddenValue [valueElsewhere]="elsewhere()" data-testid="hidden" />
		</div>
	`,
})
class ElsewhereHost {
	public readonly elsewhere = signal(false);
}

@Component({
	imports: [OuterControl, BrnFormControlInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestOuterControl>
			<input brnFormControlInput hiddenValue data-testid="hidden" />
			@if (visible()) {
				<input brnFormControlInput type="checkbox" />
			}
		</div>
	`,
})
class VisibleBesideHiddenHost {
	public readonly visible = signal(true);
}

@Directive({
	selector: '[brnTestNestedControl]',
	providers: [
		provideBrnFormControl<boolean>({ idPrefix: 'nested-', equalProposal: 'refused', ...BRN_CHECKED_CONTROL }),
	],
	hostDirectives: [BrnFormControl],
})
class NestedControl {}

@Component({
	imports: [OuterControl, NestedControl, BrnFormControlInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestOuterControl>
			<input brnFormControlInput hiddenValue data-testid="hidden" />
			<div brnTestNestedControl>
				<input brnFormControlInput hiddenValue />
			</div>
		</div>
	`,
})
class NestedControlHost {}

@Component({
	imports: [BrnFormControl, BrnFormControlInput],
	providers: [
		provideBrnFormControl<boolean>({ idPrefix: 'apart-', equalProposal: 'refused', ...BRN_CHECKED_CONTROL }),
		provideBrnFormControlMembers(() => ({ formValue: () => null, focusTarget: () => null })),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnFormControl>
			<input brnFormControlInput hiddenValue />
		</div>
	`,
})
class MembersApartHost {}

function hidden(): HTMLInputElement {
	const element = document.querySelector<HTMLInputElement>('[data-testid="hidden"]');
	if (element === null) throw new Error('no hidden input');
	return element;
}

function registryOf(fixture: ComponentFixture<unknown>): BrnFormControlMembersRegistry {
	const outer = fixture.debugElement.children[0];
	if (outer === undefined) throw new Error('no outer control');
	return outer.injector.get(BrnFormControlMembersRegistry);
}

function rect(element: HTMLElement): { top: number; width: number; height: number } {
	const { top, width, height } = element.getBoundingClientRect();
	return { top, width, height };
}

describe('BrnFormControlInput as the hidden value input', () => {
	it('is type="hidden" when the control takes no part in a form', () => {
		const fixture = TestBed.createComponent(HiddenValueHost);
		fixture.detectChanges();
		expect(hidden().getAttribute('type')).toBe('hidden');
		fixture.destroy();
	});

	it.each([
		{ label: 'name', setup: (host: HiddenValueHost) => host.name.set('field') },
		{ label: 'autoComplete', setup: (host: HiddenValueHost) => host.autoComplete.set('country') },
		{ label: 'required', setup: (host: HiddenValueHost) => host.required.set(true) },
		{ label: 'focusable', setup: (host: HiddenValueHost) => host.focusable.set(true) },
	])('is a text input when $label is set', ({ setup }) => {
		const fixture = TestBed.createComponent(HiddenValueHost);
		setup(fixture.componentInstance);
		fixture.detectChanges();
		expect(hidden().hasAttribute('type')).toBe(false);
		fixture.destroy();
	});

	it('is a text input inside a field', () => {
		const fixture = TestBed.createComponent(InFieldHost);
		fixture.detectChanges();
		expect(hidden().hasAttribute('type')).toBe(false);
		fixture.destroy();
	});

	it('keeps the type of a native input that is not a hidden value input', () => {
		const fixture = TestBed.createComponent(NativeHost);
		fixture.detectChanges();
		expect(hidden().getAttribute('type')).toBe('checkbox');
		fixture.destroy();
	});

	it('is not required while other inputs carry the value', () => {
		const fixture = TestBed.createComponent(ElsewhereHost);
		fixture.detectChanges();
		expect(hidden().required).toBe(true);
		fixture.componentInstance.elsewhere.set(true);
		fixture.detectChanges();
		expect(hidden().required).toBe(false);
		fixture.destroy();
	});

	it('registers with the members registry and unregisters on destroy', () => {
		const fixture = TestBed.createComponent(HiddenValueHost);
		fixture.detectChanges();
		const registry = registryOf(fixture);
		expect(registry.input()).toBe(hidden());
		fixture.destroy();
		expect(registry.input()).toBeNull();
	});

	it('leaves the member slot to the hidden value input beside a visible input of the same control', () => {
		const fixture = TestBed.createComponent(VisibleBesideHiddenHost);
		fixture.detectChanges();
		const registry = registryOf(fixture);
		expect(registry.input()).toBe(hidden());
		fixture.componentInstance.visible.set(false);
		fixture.detectChanges();
		expect(registry.input()).toBe(hidden());
		fixture.destroy();
	});

	it('keeps the hidden value input of a nested control out of the outer control', () => {
		const fixture = TestBed.createComponent(NestedControlHost);
		fixture.detectChanges();
		expect(registryOf(fixture).input()).toBe(hidden());
		fixture.destroy();
	});

	it('refuses a members registry on an element without a form control', () => {
		const fixture = TestBed.createComponent(MembersApartHost);
		expect(() => {
			fixture.detectChanges();
		}).toThrow('the element that provides the members has no form control');
	});

	it('grows from zero size to an on-screen 1px box when reported invalid, and stays grown', () => {
		const fixture = TestBed.createComponent(HiddenValueHost);
		fixture.componentInstance.required.set(true);
		fixture.detectChanges();
		const input = hidden();
		input.setCustomValidity('Invalid');
		expect(rect(input)).toEqual({ top: 0, width: 0, height: 0 });
		input.reportValidity();
		fixture.detectChanges();
		expect(rect(input)).toEqual({ top: 0, width: 1, height: 1 });
		input.setCustomValidity('');
		fixture.detectChanges();
		expect(rect(input)).toEqual({ top: 0, width: 1, height: 1 });
		fixture.destroy();
	});
});
