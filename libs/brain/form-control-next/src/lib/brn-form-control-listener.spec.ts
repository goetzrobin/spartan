import { ChangeDetectionStrategy, Component, type ComponentRef, inject, signal, ViewContainerRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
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
	type BrnFormControlValueSource,
} from './model/brn-form-control-model';

class TestLog implements BrnFormControlGovernor<string> {
	public readonly governance = signal<BrnFormControlGovernance<string>>(BRN_FORM_CONTROL_OWN);
	public readonly entries: string[] = [];

	public propose(value: string, _reason: unknown, _cause: Event, settle: BrnFormControlSettle): void {
		if (value === 'undecidable') throw new Error('governor failed');
		settle('emitted');
	}

	public valueChanged(value: string, source: BrnFormControlValueSource): void {
		if (value === 'unshowable') throw new Error('label failed');
		this.entries.push(`heard ${value} ${source}`);
	}

	public formWritten(): void {
		return undefined;
	}

	public disabledChanged(disabled: boolean): void {
		this.entries.push(disabled ? 'heard disabled' : 'heard enabled');
	}
}

@Component({
	selector: 'brn-test-told',
	providers: [
		provideBrnFormControl<string>({
			idPrefix: 'brn-test-told-',
			equalProposal: 'reported',
			empty: '',
			parse: (raw) => (typeof raw === 'string' ? raw : ''),
			equal: (a, b) => {
				if (b === 'incomparable') throw new Error('comparison failed');
				return a === b;
			},
		}),
		TestLog,
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useExisting: TestLog },
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnFormControl],
	template: 'told',
})
class TestTold {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
	public readonly accessor = inject<BrnFormControl<string>>(BrnFormControl);
	public readonly entries = inject(TestLog).entries;
}

@Component({
	selector: 'brn-test-form',
	imports: [TestTold, ReactiveFormsModule, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field"><brn-test-told [formControl]="form" /></div>
	`,
})
class TestForm {
	public readonly form = new FormControl('a', { nonNullable: true });
}

@Component({
	selector: 'brn-test-in-field',
	imports: [TestTold, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field"><brn-test-told /></div>
	`,
})
class TestInField {}

@Component({ selector: 'brn-test-container', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class TestContainer {
	public readonly container = inject(ViewContainerRef);
}

function driven({ control, accessor, entries }: TestTold) {
	accessor.valueChange.subscribe((value) => entries.push(`emitted ${value} at ${control.value()}`));
	entries.length = 0;
	const propose = (value: string): void => {
		control.propose(value, 'none', null, (outcome) => entries.push(`${value} ${outcome}`));
	};
	return { control, accessor, entries, propose };
}

async function renderForm() {
	const fixture = TestBed.createComponent(TestForm);
	await fixture.whenStable();
	const told = driven(fixture.debugElement.query(By.directive(TestTold)).componentInstance as TestTold);
	return { ...told, form: fixture.componentInstance.form, rendered: () => fixture.whenStable() };
}

function renderTold(): ReturnType<typeof driven> & { readonly told: ComponentRef<TestTold> } {
	const fixture = TestBed.createComponent(TestContainer);
	const told = fixture.componentInstance.container.createComponent(TestTold);
	fixture.detectChanges();
	told.instance.accessor.writeValue('a');
	return { ...driven(told.instance), told };
}

describe('BrnFormControl while its form handles a change', () => {
	it('takes a value that the form sets from valueChanges, after it has announced its own', async () => {
		const { control, entries, propose, form } = await renderForm();
		form.valueChanges.subscribe((value) => {
			if (value === 'b') form.setValue('x');
		});
		propose('b');
		expect(entries.map((entry) => entry.replace(/ at .*/, ''))).toEqual([
			'emitted b',
			'b emitted',
			'heard b proposed',
			'heard x written',
		]);
		expect(control.value()).toBe('x');
		expect(form.value).toBe('x');
	});

	it('reads the value it announces in a valueChange handler', async () => {
		const { entries, propose, form } = await renderForm();
		form.valueChanges.subscribe((value) => {
			if (value === 'b') form.setValue('x');
		});
		propose('b');
		expect(entries[0]).toBe('emitted b at b');
	});

	it('hears the same value once when the form sets it again', () => {
		const { accessor, control, entries, propose } = renderTold();
		accessor.registerOnChange((value: string) => {
			accessor.writeValue(value);
		});
		propose('b');
		expect(entries).toEqual(['emitted b at b', 'b emitted', 'heard b proposed']);
		expect(control.value()).toBe('b');
	});

	it('hears only the last of two values that the form writes', () => {
		const { accessor, control, entries, propose } = renderTold();
		accessor.registerOnChange(() => {
			accessor.writeValue('x');
			accessor.writeValue('y');
		});
		propose('b');
		expect(entries).toEqual(['emitted b at b', 'b emitted', 'heard b proposed', 'heard y written']);
		expect(control.value()).toBe('y');
	});

	it('keeps the value of the form that is bound meanwhile, and reports to it', () => {
		const { accessor, control, propose } = renderTold();
		const reported: string[] = [];
		accessor.registerOnChange(() => {
			accessor.writeValue('old');
			accessor.writeValue('new');
			accessor.registerOnChange((value: string) => reported.push(value));
		});
		propose('b');
		expect(control.value()).toBe('new');
		propose('c');
		expect(reported).toEqual(['c']);
	});

	it('keeps a value that a valueChange handler writes over one the form wrote before', () => {
		const { accessor, control, entries, propose } = renderTold();
		accessor.registerOnChange(() => {
			accessor.writeValue('x');
		});
		accessor.valueChange.subscribe(() => {
			accessor.writeValue('y');
		});
		propose('b');
		expect(entries.slice(2)).toEqual(['heard b proposed', 'heard x written', 'heard y written']);
		expect(control.value()).toBe('y');
	});

	it('takes the next change after a value of the form that cannot be compared', () => {
		const { accessor, control, entries, propose } = renderTold();
		accessor.registerOnChange((value: string) => {
			if (value === 'b') accessor.writeValue('incomparable');
		});
		expect(() => {
			propose('b');
		}).toThrow('comparison failed');
		expect(entries).toEqual(['emitted b at b', 'b emitted', 'heard b proposed']);
		propose('c');
		expect(entries.slice(3)).toEqual(['emitted c at c', 'c emitted', 'heard c proposed']);
		expect(control.value()).toBe('c');
	});

	it('compares a change that the form proposes with the value the form wrote before it', () => {
		const { accessor, control, entries, propose } = renderTold();
		const reported: string[] = [];
		accessor.registerOnChange((value: string) => {
			reported.push(value);
			if (reported.length > 1) return;
			accessor.writeValue('x');
			propose('b');
		});
		propose('b');
		expect(entries.slice(2)).toEqual([
			'heard b proposed',
			'heard x written',
			'emitted b at b',
			'b emitted',
			'heard b proposed',
		]);
		expect(reported).toEqual(['b', 'b']);
		expect(control.value()).toBe('b');
	});

	it('announces the change that waits after a value of the form that cannot be compared', () => {
		const { accessor, control, entries, propose } = renderTold();
		accessor.registerOnChange((value: string) => {
			if (value === 'b') accessor.writeValue('incomparable');
		});
		accessor.valueChangeDetails.subscribe(({ value }) => {
			if (value === 'b') propose('c');
		});
		expect(() => {
			propose('b');
		}).toThrow('comparison failed');
		expect(entries.slice(3)).toEqual(['emitted c at c', 'c emitted', 'heard c proposed']);
		expect(control.value()).toBe('c');
	});

	it('finishes a change although the one that waits cannot be compared', () => {
		const { accessor, control, entries, propose } = renderTold();
		accessor.registerOnChange(() => undefined);
		accessor.valueChangeDetails.subscribe(({ value }) => {
			if (value === 'b') propose('incomparable');
		});
		expect(() => {
			propose('b');
		}).toThrow('comparison failed');
		expect(entries).toEqual(['emitted b at b', 'b emitted', 'heard b proposed', 'incomparable refused']);
		propose('c');
		expect(entries.slice(4)).toEqual(['emitted c at c', 'c emitted', 'heard c proposed']);
		expect(control.value()).toBe('c');
	});

	it('keeps the order of changes that a listener proposes before and after it cancels', () => {
		const { accessor, control, entries, propose } = renderTold();
		accessor.valueChangeDetails.subscribe(({ value, cancel }) => {
			if (value !== 'b') return;
			propose('c');
			cancel();
			propose('d');
		});
		propose('b');
		expect(entries.filter((entry) => !entry.startsWith('heard'))).toEqual([
			'b refused',
			'emitted c at c',
			'c emitted',
			'emitted d at d',
			'd emitted',
		]);
		expect(control.value()).toBe('d');
	});

	it('answers the changes that wait in their order when a valueChange handler destroys the control', () => {
		const { accessor, entries, propose, told } = renderTold();
		accessor.valueChangeDetails.subscribe(({ value }) => {
			if (value !== 'b') return;
			propose('c');
			propose('d');
		});
		accessor.valueChange.subscribe(() => {
			told.destroy();
		});
		propose('b');
		expect(entries.filter((entry) => entry.endsWith('refused'))).toEqual(['c refused', 'd refused']);
	});

	it('hears that the form disabled it after it has heard the outcome', () => {
		const { accessor, control, entries, propose } = renderTold();
		accessor.registerOnChange(() => {
			accessor.setDisabledState(true);
		});
		propose('b');
		expect(entries).toEqual(['emitted b at b', 'b emitted', 'heard b proposed', 'heard disabled']);
		expect(control.disabled()).toBe(true);
	});

	it('hears that the form disabled it although the asker throws on the outcome', () => {
		const { accessor, control, entries } = renderTold();
		accessor.registerOnChange(() => {
			accessor.setDisabledState(true);
		});
		expect(() => {
			control.propose('b', 'none', null, () => {
				throw new Error('asker failed');
			});
		}).toThrow('asker failed');
		expect(entries).toEqual(['emitted b at b', 'heard disabled']);
	});

	it('refuses a change that waits when the form disables the control', () => {
		const { accessor, control, entries, propose } = renderTold();
		accessor.registerOnChange(() => {
			accessor.setDisabledState(true);
		});
		accessor.valueChangeDetails.subscribe(({ value }) => {
			if (value === 'b') propose('c');
		});
		propose('b');
		expect(entries).toEqual(['emitted b at b', 'b emitted', 'heard b proposed', 'heard disabled', 'c refused']);
		expect(control.value()).toBe('b');
	});

	it('says destroyed for a change whose form destroys the control', () => {
		const { accessor, entries, propose, told } = renderTold();
		accessor.registerOnChange(() => {
			told.destroy();
		});
		propose('b');
		expect(entries).toEqual(['b destroyed']);
	});
});

describe('BrnFormControl when its form moves the focus away while it handles a change', () => {
	interface Leaving {
		readonly writes?: string;
		readonly throws: boolean;
		touched(accessor: BrnFormControl<string>): void;
	}

	async function leave({ writes, throws, touched }: Leaving) {
		const { accessor, control, entries, propose, told } = renderTold();
		const host = told.location.nativeElement as HTMLElement;
		host.tabIndex = 0;
		accessor.registerOnChange(() => {
			if (writes !== undefined) accessor.writeValue(writes);
			host.blur();
			if (throws) throw new Error('form failed');
		});
		const left = vi.fn(() => {
			touched(accessor);
		});
		accessor.registerOnTouched(left);
		await userEvent.click(host);
		expect(document.activeElement).toBe(host);
		const errors: unknown[] = [];
		try {
			propose('b');
		} catch (error) {
			errors.push(error);
		}
		expect(errors).toEqual(throws ? [new Error('form failed')] : []);
		expect(left).toHaveBeenCalledTimes(1);
		return { control, heard: entries.filter((entry) => entry.startsWith('heard')) };
	}

	describe.each([
		{ form: 'returns', throws: false },
		{ form: 'throws', throws: true },
	])('and then $form', ({ throws }) => {
		it('ends at the value that its touched handler writes over the one it wrote before', async () => {
			const { control, heard } = await leave({
				writes: 'x',
				throws,
				touched: (accessor) => {
					accessor.writeValue('z');
				},
			});
			expect(control.value()).toBe('z');
			expect(heard.at(-1)).toBe('heard z written');
		});

		it('hears once that its touched handler disabled it', async () => {
			const { control, heard } = await leave({
				throws,
				touched: (accessor) => {
					accessor.setDisabledState(true);
				},
			});
			expect(control.disabled()).toBe(true);
			expect(control.value()).toBe('b');
			expect(heard).toEqual(['heard b proposed', 'heard disabled']);
		});

		it('takes both, a value and the disabling, from its touched handler', async () => {
			const { control, heard } = await leave({
				writes: 'x',
				throws,
				touched: (accessor) => {
					accessor.writeValue('z');
					accessor.setDisabledState(true);
				},
			});
			expect(control.value()).toBe('z');
			expect(control.disabled()).toBe(true);
			expect(heard.filter((entry) => entry === 'heard disabled')).toHaveLength(1);
			expect(heard.filter((entry) => entry.endsWith('written')).at(-1)).toBe('heard z written');
		});
	});
});

describe('BrnFormControl when its governor cannot show a value', () => {
	it('still reports the next value to its field', async () => {
		const { form, rendered } = await renderForm();
		const field = document.querySelector('[data-testid="field"]');
		form.setValue('');
		await rendered();
		expect(field).not.toHaveAttribute('data-filled');
		expect(() => {
			form.setValue('unshowable');
		}).toThrow('label failed');
		await rendered();
		expect(field).toHaveAttribute('data-filled');
		form.setValue('');
		await rendered();
		expect(field).not.toHaveAttribute('data-filled');
	});
});

describe('BrnFormControl when the asker throws on the outcome', () => {
	it('still reports this value and the next one to its field', async () => {
		const fixture = TestBed.createComponent(TestInField);
		await fixture.whenStable();
		const { control } = driven(fixture.debugElement.query(By.directive(TestTold)).componentInstance as TestTold);
		const field = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="field"]');
		expect(field).not.toHaveAttribute('data-filled');
		expect(() => {
			control.propose('b', 'none', null, () => {
				throw new Error('asker failed');
			});
		}).toThrow('asker failed');
		await fixture.whenStable();
		expect(field).toHaveAttribute('data-filled');
		control.propose('', 'none', null);
		await fixture.whenStable();
		expect(field).not.toHaveAttribute('data-filled');
	});
});

describe('BrnFormControl when its governor throws before it answers', () => {
	it('refuses the change and takes the next one', () => {
		const fixture = TestBed.createComponent(TestContainer);
		const told = fixture.componentInstance.container.createComponent(TestTold);
		fixture.detectChanges();
		const governor = told.injector.get(TestLog);
		governor.governance.set({ kind: 'governed', value: 'a', locked: false });
		const { entries, propose } = driven(told.instance);
		expect(() => {
			propose('undecidable');
		}).toThrow('governor failed');
		expect(entries).toEqual(['undecidable refused']);
		propose('b');
		expect(entries.slice(1)).toEqual(['emitted b at a', 'b emitted']);
	});
});

describe('BrnFormControl when its form throws', () => {
	const refuses = (): never => {
		throw new Error('form failed');
	};

	it('throws to the caller, keeps the value the form has, and emits nothing, different from Base UI', async () => {
		const { control, entries, propose, form } = await renderForm();
		form.setValidators(({ value }) => (value === 'b' ? refuses() : null));
		expect(() => {
			propose('b');
		}).toThrow('form failed');
		expect(entries).toEqual(['b failed', 'heard b proposed']);
		expect(form.value).toBe('b');
		expect(control.value()).toBe('b');
	});

	it('takes the next change', async () => {
		const { control, entries, propose, form } = await renderForm();
		form.setValidators(({ value }) => (value === 'b' ? refuses() : null));
		expect(() => {
			propose('b');
		}).toThrow('form failed');
		propose('c');
		expect(entries.slice(2)).toEqual(['emitted c at c', 'c emitted', 'heard c proposed']);
		expect(control.value()).toBe('c');
	});

	it('announces the change that waited', () => {
		const { accessor, control, entries, propose } = renderTold();
		accessor.registerOnChange((value: string) => (value === 'b' ? refuses() : undefined));
		accessor.valueChangeDetails.subscribe(({ value }) => {
			if (value === 'b') propose('c');
		});
		expect(() => {
			propose('b');
		}).toThrow('form failed');
		expect(entries).toEqual(['b failed', 'heard b proposed', 'emitted c at c', 'c emitted', 'heard c proposed']);
		expect(control.value()).toBe('c');
	});

	it('still takes a value that the form wrote before it threw', () => {
		const { accessor, control, entries, propose } = renderTold();
		accessor.registerOnChange(() => {
			accessor.writeValue('x');
			refuses();
		});
		expect(() => {
			propose('b');
		}).toThrow('form failed');
		expect(entries).toEqual(['b failed', 'heard b proposed', 'heard x written']);
		expect(control.value()).toBe('x');
	});

	it('says failed for an equal value that it reports again', () => {
		const { accessor, entries, propose } = renderTold();
		accessor.registerOnChange(refuses);
		expect(() => {
			propose('a');
		}).toThrow('form failed');
		expect(entries).toEqual(['a failed']);
	});
});
