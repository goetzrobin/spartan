import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { userEvent } from 'vitest/browser';
import { BrnFormControl } from './brn-form-control';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_GOVERNOR,
	type BrnFormControlGovernor,
	type BrnFormControlRef,
	provideBrnFormControl,
} from './brn-form-control-token';
import {
	BRN_FORM_CONTROL_OWN,
	type BrnFormControlGovernance,
	type BrnFormControlSettle,
} from './model/brn-form-control-model';

class TestGovernor implements BrnFormControlGovernor<string> {
	public readonly governance = signal<BrnFormControlGovernance<string>>(BRN_FORM_CONTROL_OWN);
	public readonly heard: string[] = [];

	public propose(_value: string, _reason: unknown, _cause: Event, settle: BrnFormControlSettle): void {
		settle('emitted');
	}

	public valueChanged(value: string): void {
		this.heard.push(value);
	}

	public formWritten(): void {
		return undefined;
	}

	public disabledChanged(disabled: boolean): void {
		this.heard.push(disabled ? 'disabled' : 'enabled');
		if (disabled) throw new Error('governor failed');
	}

	public readonlyChanged(readonly: boolean): void {
		this.heard.push(readonly ? 'readonly' : 'writable');
	}
}

@Component({
	selector: 'brn-test-left',
	providers: [
		provideBrnFormControl<string>({
			idPrefix: 'brn-test-left-',
			equalProposal: 'reported',
			empty: '',
			parse: (raw) => (typeof raw === 'string' ? raw : ''),
			equal: (a, b) => a === b,
		}),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnFormControl, inputs: ['value', 'readonly'] }],
	host: { tabindex: '0' },
	template: 'left',
})
class TestLeft {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
	public readonly accessor = inject<BrnFormControl<string>>(BrnFormControl);
}

@Component({
	selector: 'brn-test-bound',
	imports: [TestLeft],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-test-left [value]="value()" />
	`,
})
class TestBound {
	public readonly value = signal('a');
}

@Component({
	selector: 'brn-test-watched',
	providers: [
		provideBrnFormControl<string>({
			idPrefix: 'brn-test-watched-',
			equalProposal: 'reported',
			empty: '',
			parse: (raw) => (typeof raw === 'string' ? raw : ''),
			equal: (a, b) => a === b,
		}),
		TestGovernor,
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useExisting: TestGovernor },
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnFormControl, inputs: ['readonly'] }],
	template: '',
})
class TestWatched {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
	public readonly accessor = inject<BrnFormControl<string>>(BrnFormControl);
	public readonly heard = inject(TestGovernor).heard;
}

async function renderBound() {
	const fixture = TestBed.createComponent(TestBound);
	await fixture.whenStable();
	const element = fixture.debugElement.query(By.directive(TestLeft));
	const { control, accessor } = element.componentInstance as TestLeft;
	const host = element.nativeElement as HTMLElement;
	const outcomes: string[] = [];
	const propose = (value: string): void => {
		control.propose(value, 'none', null, (outcome) => outcomes.push(`${value} ${outcome}`));
	};
	await userEvent.click(host);
	expect(document.activeElement).toBe(host);
	return { fixture, control, accessor, host, outcomes, propose };
}

describe('BrnFormControl whose touched handler runs while the form is told about a change', () => {
	it('refuses a change of that handler when a valueChange handler disables the control', async () => {
		const { control, accessor, host, outcomes, propose } = await renderBound();
		const reported: string[] = [];
		accessor.registerOnChange((value: string) => {
			reported.push(value);
			host.blur();
		});
		accessor.registerOnTouched(() => {
			propose('d');
		});
		accessor.valueChange.subscribe(() => {
			accessor.setDisabledState(true);
		});
		propose('b');
		expect(outcomes).toEqual(['b emitted', 'd refused']);
		expect(reported).toEqual(['b']);
		expect(control.value()).toBe('b');
		expect(control.disabled()).toBe(true);
	});

	it('ends at the bound value that arrives after the one the form wrote', async () => {
		const { fixture, control, accessor, host, propose } = await renderBound();
		accessor.registerOnChange(() => {
			accessor.writeValue('x');
			host.blur();
		});
		accessor.registerOnTouched(() => {
			fixture.componentInstance.value.set('b');
			fixture.detectChanges();
		});
		propose('b');
		expect(control.value()).toBe('b');
	});
});

describe('BrnFormControl whose governor throws when it hears that the form disabled the control', () => {
	it('still tells it that the control became read-only in the same change', () => {
		const fixture = TestBed.createComponent(TestWatched);
		fixture.detectChanges();
		const { control, accessor, heard } = fixture.componentInstance;
		accessor.registerOnChange(() => {
			accessor.setDisabledState(true);
			fixture.componentRef.setInput('readonly', true);
			fixture.detectChanges();
		});
		heard.length = 0;
		expect(() => {
			control.propose('b', 'none', null);
		}).toThrow('governor failed');
		expect(heard).toEqual(['b', 'disabled', 'readonly']);
	});
});
