import { ChangeDetectionStrategy, Component, inject, Injector, input } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { render, screen } from '@testing-library/angular';
import { BrnFormControl } from './brn-form-control';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_OPTIONS,
	type BrnFormControlOptions,
	type BrnFormControlRef,
	brnMultipleStart,
	provideBrnFormControl,
} from './brn-form-control-token';

type Choice = readonly string[] | string | null;

function same(a: Choice, b: Choice): boolean {
	return Array.isArray(a) && Array.isArray(b) ? a.join() === b.join() && a.length === b.length : a === b;
}

@Component({
	selector: 'brn-test-choices',
	providers: [
		{
			provide: BRN_FORM_CONTROL_OPTIONS,
			useFactory: (): BrnFormControlOptions<Choice> => {
				const injector = inject(Injector);
				return {
					idPrefix: 'brn-test-choices-',
					equalProposal: 'announced',
					empty: null,
					start: () => brnMultipleStart(injector.get(TestChoices).multiple()),
					filled: (value) => value !== null && value.length > 0,
					parse: (raw) => (raw ?? null) as Choice,
					equal: same,
				};
			},
		},
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnFormControl, inputs: ['value', 'defaultValue'], outputs: ['touched'] }],
	template: '',
})
class TestChoices {
	public readonly multiple = input(false);
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<Choice>;
}

@Component({
	selector: 'brn-test-plain-choices',
	providers: [
		provideBrnFormControl<Choice>({
			idPrefix: 'brn-test-plain-choices-',
			equalProposal: 'announced',
			empty: null,
			start: () => brnMultipleStart(true),
			parse: (raw) => (raw ?? null) as Choice,
			equal: same,
		}),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnFormControl],
	template: '',
})
class TestPlainChoices {}

async function choices(attributes: string, properties: object = {}) {
	const view = await render<{ value?: Choice; multiple?: boolean }>(
		`<div brnField data-testid="field"><brn-test-choices ${attributes} /></div>`,
		{
			imports: [TestChoices, ReactiveFormsModule, FormsModule, ...BrnFieldImports],
			componentProperties: { ...properties },
		},
	);
	await view.fixture.whenStable();
	const { control } = view.fixture.debugElement.query(By.directive(TestChoices)).componentInstance as TestChoices;
	const marks = () => ['data-dirty', 'data-filled'].filter((name) => screen.getByTestId('field').hasAttribute(name));
	const propose = async (value: Choice) => {
		control.propose(value, 'none', null);
		await view.fixture.whenStable();
	};
	return { control, marks, propose, view };
}

async function modes(properties: { multiple: boolean; value?: Choice }) {
	const found = await choices('[multiple]="multiple" [value]="value"', { value: undefined, ...properties });
	const { control, view } = found;
	const change = async (next: { multiple?: boolean; value?: Choice }): Promise<void> => {
		Object.assign(view.fixture.componentInstance, next);
		view.fixture.changeDetectorRef.markForCheck();
		await view.fixture.whenStable();
	};
	const turn = async (multiple: boolean): Promise<Choice> => {
		await change({ multiple });
		control.startChanged();
		await view.fixture.whenStable();
		return control.value();
	};
	return { ...found, bind: (value: Choice) => change({ value }), turn };
}

describe('the value a multiple control starts with', () => {
	it.each([
		['no value', '[multiple]="true"', []],
		['a default of null', '[multiple]="true" [defaultValue]="null"', []],
		['a default', '[multiple]="true" [defaultValue]="[\'a\']"', ['a']],
		['a bound null', '[multiple]="true" [value]="null"', null],
		['a single mode', '', null],
	])('with %s', async (_name, attributes, expected) => {
		const { control, marks } = await choices(attributes);
		expect(control.value()).toEqual(expected);
		expect(marks()).toEqual(expected === null || expected.length === 0 ? [] : ['data-filled']);
	});

	it('leaves the field clean again once the last choice is taken away', async () => {
		const { marks, propose } = await choices('[multiple]="true"');
		await propose(['a']);
		expect(marks()).toEqual(['data-dirty', 'data-filled']);
		await propose([]);
		expect(marks()).toEqual([]);
	});

	it.each([{ written: null }, { written: [] }, { written: ['a'] }])(
		'keeps $written that a reactive form writes',
		async ({ written }) => {
			const form = new FormControl<Choice>(written, [Validators.required]);
			const { control } = await choices('[multiple]="true" [formControl]="form"', { form });
			expect(control.value()).toEqual(written);
			expect(form.value).toEqual(written);
			expect(form.dirty).toBe(false);
		},
	);

	it('is empty for a required reactive form before the first choice and after the last one', async () => {
		const form = new FormControl<Choice>(null, [Validators.required]);
		const { propose } = await choices('[multiple]="true" [formControl]="form"', { form });
		expect(form.hasError('required')).toBe(true);
		await propose(['a']);
		expect(form.valid).toBe(true);
		await propose([]);
		expect(form.hasError('required')).toBe(true);
	});

	it.each([{ model: undefined }, { model: null }, { model: ['a'] }])(
		'keeps $model that ngModel writes, and tells the app nothing',
		async ({ model }) => {
			const changed = vi.fn();
			const { control } = await choices('[multiple]="true" [ngModel]="model" (ngModelChange)="changed($event)"', {
				model,
				changed,
			});
			expect(control.value()).toEqual(model ?? null);
			expect(changed).not.toHaveBeenCalled();
		},
	);

	it('stays clean when a bound value turns from undefined into null, and after the parent takes a choice back', async () => {
		const { control, marks, view } = await choices('[multiple]="true" [value]="value"', { value: undefined });
		const bind = async (value: Choice): Promise<void> => {
			view.fixture.componentInstance.value = value;
			view.fixture.changeDetectorRef.markForCheck();
			await view.fixture.whenStable();
		};
		expect(control.value()).toEqual([]);
		await bind(null);
		expect(control.value()).toBeNull();
		expect(control.dirty()).toBe(false);
		expect(marks()).toEqual([]);
		await bind(['a']);
		expect(control.dirty()).toBe(true);
		expect(marks()).toEqual(['data-dirty', 'data-filled']);
		await bind(null);
		expect(control.dirty()).toBe(false);
		expect(marks()).toEqual([]);
	});

	it('gives a validator of the field the value as it is, a bound null included, as Base UI does', async () => {
		const validate = vi.fn(() => null);
		const view = await render(
			`<form brnForm><div brnField [validate]="validate"><brn-test-choices [multiple]="true" [value]="null" /></div></form>`,
			{ imports: [TestChoices, ...BrnFieldImports], componentProperties: { validate } },
		);
		await view.fixture.whenStable();
		document.querySelector('form')?.requestSubmit();
		await view.fixture.whenStable();
		expect(validate).toHaveBeenCalledWith(null, expect.anything());
	});

	it('validates again when a bound null turns into an empty list, as Base UI does', async () => {
		const validate = vi.fn((value: unknown) => (value === null ? 'Choose' : null));
		const view = await render<{ value: Choice; validate: typeof validate }>(
			`<div brnField data-testid="field" validationMode="onChange" [validate]="validate">
				<brn-test-choices [multiple]="true" [value]="value" />
			</div>`,
			{ imports: [TestChoices, ...BrnFieldImports], componentProperties: { value: ['a'], validate } },
		);
		await view.fixture.whenStable();
		const bind = async (value: Choice): Promise<void> => {
			view.fixture.componentInstance.value = value;
			view.fixture.changeDetectorRef.markForCheck();
			await view.fixture.whenStable();
		};
		await bind(null);
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid');
		await bind([]);
		expect(validate).toHaveBeenLastCalledWith([], expect.anything());
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-invalid');
	});

	it('validates in onChange mode when a bound value turns from undefined into null, as Base UI does', async () => {
		const validate = vi.fn((value: unknown) => (value === null ? 'Choose' : null));
		const view = await render<{ value: Choice | undefined; validate: typeof validate }>(
			`<div brnField data-testid="field" validationMode="onChange" [validate]="validate">
				<brn-test-choices [multiple]="true" [value]="value" />
			</div>`,
			{ imports: [TestChoices, ...BrnFieldImports], componentProperties: { value: undefined, validate } },
		);
		await view.fixture.whenStable();
		expect(validate).not.toHaveBeenCalled();
		view.fixture.componentInstance.value = null;
		view.fixture.changeDetectorRef.markForCheck();
		await view.fixture.whenStable();
		expect(validate).toHaveBeenLastCalledWith(null, expect.anything());
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-dirty');
	});

	it('validates again when a touched handler turns the null that was blurred into an empty list', async () => {
		const view = await render<{ value: Choice; validate: (value: unknown) => string | null }>(
			`<div brnField data-testid="field" validationMode="onBlur" [validate]="validate">
				<brn-test-choices tabindex="0" data-testid="choices" [multiple]="true" [value]="value" (touched)="value = []" />
			</div>`,
			{
				imports: [TestChoices, ...BrnFieldImports],
				componentProperties: { value: null, validate: (value) => (value === null ? 'Choose' : null) },
			},
		);
		await view.fixture.whenStable();
		screen.getByTestId('choices').focus();
		screen.getByTestId('choices').blur();
		await view.fixture.whenStable();
		expect(screen.getByTestId('field')).toHaveAttribute('data-touched');
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-invalid');
	});

	it('counts no value as given before the first choice', async () => {
		const untouched = await choices('[multiple]="true"');
		expect(untouched.control.valueGiven()).toBe(false);
	});

	it('is clean again after a reset of the form around it, once the parent takes a choice back', async () => {
		const view = await render<{ value: Choice }>(
			`<form brnForm><div brnField data-testid="field"><brn-test-choices [multiple]="true" [value]="value" /></div></form>`,
			{ imports: [TestChoices, ...BrnFieldImports], componentProperties: { value: null } },
		);
		await view.fixture.whenStable();
		const bind = async (value: Choice): Promise<void> => {
			view.fixture.componentInstance.value = value;
			view.fixture.changeDetectorRef.markForCheck();
			await view.fixture.whenStable();
		};
		document.querySelector('form')?.reset();
		await new Promise((resolve) => setTimeout(resolve));
		await view.fixture.whenStable();
		await bind(['a']);
		expect(screen.getByTestId('field')).toHaveAttribute('data-dirty');
		await bind(null);
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-dirty');
	});

	it('has the value of the other mode when the mode changes before the first choice', async () => {
		const { control, view } = await choices('[multiple]="multiple"', { multiple: true });
		const inner = view.fixture.debugElement.query(By.directive(TestChoices)).componentInstance as TestChoices;
		const turn = async (multiple: boolean): Promise<void> => {
			view.fixture.componentInstance.multiple = multiple;
			view.fixture.changeDetectorRef.markForCheck();
			await view.fixture.whenStable();
			inner.control.startChanged();
		};
		await turn(false);
		expect(control.value()).toBeNull();
		control.propose('a', 'none', null);
		control.propose(null, 'none', null);
		expect(control.dirty()).toBe(false);
		await turn(true);
		expect(control.value()).toEqual([]);
	});

	it('keeps a choice when the mode changes', async () => {
		const { control, propose, turn } = await modes({ multiple: true });
		await propose(['a']);
		await turn(false);
		expect(control.value()).toEqual(['a']);
	});

	it('keeps a bound null when the mode changes, and its field stays clean', async () => {
		const { control, marks, turn } = await modes({ multiple: false, value: null });
		expect(await turn(true)).toBeNull();
		expect(control.value()).toBeNull();
		expect(marks()).toEqual([]);
	});

	it('leaves the field clean once a choice is taken away, also after the mode changed', async () => {
		const { marks, propose, turn } = await modes({ multiple: true });
		await turn(false);
		expect(marks()).toEqual([]);
		await propose('a');
		expect(marks()).toEqual(['data-dirty', 'data-filled']);
		await propose(null);
		expect(marks()).toEqual([]);
	});

	it.each([
		{ before: false, choice: ['a'] },
		{ before: true, choice: 'a' },
	])('leaves the field clean when a bound null comes back after the mode changed from $before', async (from) => {
		const { bind, control, marks, turn } = await modes({ multiple: from.before, value: null });
		await turn(!from.before);
		await bind(from.choice);
		expect(marks()).toEqual(['data-dirty', 'data-filled']);
		await bind(null);
		expect(control.dirty()).toBe(false);
		expect(marks()).toEqual([]);
	});

	it('leaves the field clean when a null is bound after the mode changed, as nobody chose', async () => {
		const { bind, control, marks, turn } = await modes({ multiple: false, value: undefined });
		await turn(true);
		expect(marks()).toEqual([]);
		await bind(null);
		expect(control.value()).toBeNull();
		expect(control.dirty()).toBe(false);
		expect(marks()).toEqual([]);
	});

	it('leaves the field clean once every choice over a bound null is taken away, different from Base UI', async () => {
		const { bind, marks } = await modes({ multiple: true, value: null });
		await bind(['a']);
		expect(marks()).toEqual(['data-dirty', 'data-filled']);
		await bind([]);
		expect(marks()).toEqual([]);
	});

	it('is not filled before the first choice when the options do not say what is filled', async () => {
		const { fixture } = await render(`<div brnField data-testid="field"><brn-test-plain-choices /></div>`, {
			imports: [TestPlainChoices, ...BrnFieldImports],
		});
		await fixture.whenStable();
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-filled');
	});
});
