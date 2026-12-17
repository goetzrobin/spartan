import {
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	Directive,
	inject,
	input,
	type OnInit,
} from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';
import { BrnField } from './brn-field';
import { BrnFieldBinding } from './brn-field-binding';
import { provideBrnFieldConfig } from './brn-field-config';
import { BrnFieldDescription } from './brn-field-description';
import { BrnFieldLabel } from './brn-field-label';
import { BRN_LABELABLE } from './brn-field-token';

@Directive({
	selector: '[brnTestFieldContainer]',
	hostDirectives: [BrnField],
})
class FieldContainer {}

@Component({
	selector: 'brn-test-field',
	imports: [BrnFieldLabel, BrnFieldDescription],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [FieldContainer],
	template: `
		<label id="field-label" brnFieldLabel>{{ label() }}</label>
		<ng-content />
		@if (hint()) {
			<span id="field-hint" brnFieldDescription>{{ hint() }}</span>
		}
	`,
})
class Field {
	public readonly label = input('');
	public readonly hint = input<string>();
}

@Directive({
	selector: 'label[brnTestLabel]',
	hostDirectives: [{ directive: BrnFieldLabel, inputs: ['id'] }],
	host: { '[attr.data-for]': '_label.htmlFor()' },
})
class ComposedLabel {
	protected readonly _label = inject(BrnFieldLabel);
}

@Component({
	selector: 'brn-test-combobox',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnFieldBinding],
	host: {
		role: 'combobox',
		tabindex: '0',
		'[id]': '_id',
		'[attr.aria-labelledby]': '_binding.labelId()',
		'[attr.aria-describedby]': '_binding.describedBy(null)',
	},
	template: '',
})
class ComposedCombobox implements OnInit {
	protected readonly _binding = inject(BrnFieldBinding);
	protected readonly _id = 'brn-test-combobox-0';
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._binding.labelable?.send({ type: 'control-id-unregistered', source: this._id });
	});

	ngOnInit(): void {
		this._binding.labelable?.send({ type: 'control-id-registered', source: this._id, id: this._id });
	}
}

@Component({
	selector: 'brn-test-custom-control',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			[id]="controlId()"
			[attr.aria-labelledby]="_labelledBy()"
			[attr.aria-describedby]="_describedBy()"
			role="textbox"
			tabindex="0"
		></div>
	`,
})
class ManuallyRegisteredControl implements OnInit {
	private readonly _labelable = inject(BRN_LABELABLE, { optional: true });
	public readonly controlId = input.required<string>();
	protected readonly _labelledBy = computed(() => this._labelable?.labelId() ?? null);
	protected readonly _describedBy = computed(() => this._labelable?.messageIds().join(' ') || null);
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._labelable?.send({ type: 'control-id-unregistered', source: this.controlId() });
	});

	ngOnInit(): void {
		this._labelable?.send({ type: 'control-id-registered', source: this.controlId(), id: this.controlId() });
	}
}

const imports = [
	...BrnFieldImports,
	ReactiveFormsModule,
	Field,
	ComposedLabel,
	ComposedCombobox,
	ManuallyRegisteredControl,
];

describe('BrnField composition, ng-primitives NgpFormField composition', () => {
	it('should wire a projected control to labels and descriptions rendered in the host component view [ngfld-59]', async () => {
		const control = new FormControl('', [Validators.required]);
		const { container, fixture } = await render(
			`<brn-test-field label="Name" hint="Your full name">
				<input id="name" [formControl]="control" brnFieldControl />
			</brn-test-field>`,
			{
				imports,
				componentProperties: { control },
				providers: [provideBrnFieldConfig({ validationMode: 'onBlur' })],
			},
		);
		await fixture.whenStable();
		const field = container.querySelector('brn-test-field');
		const label = container.querySelector('label');
		const input = container.querySelector('input');
		expect(label).toHaveAttribute('for', 'name');
		expect(input).toHaveAttribute('aria-labelledby', 'field-label');
		expect(input).toHaveAttribute('aria-describedby', 'field-hint');
		expect(field).not.toHaveAttribute('data-invalid');
		expect(field).not.toHaveAttribute('data-valid');
		expect(field).not.toHaveAttribute('data-touched');

		control.markAsTouched();
		fixture.detectChanges();
		await fixture.whenStable();
		expect(field).toHaveAttribute('data-invalid', '');
		expect(field).toHaveAttribute('data-touched', '');

		control.setValue('Ada');
		control.markAsDirty();
		fixture.detectChanges();
		await fixture.whenStable();
		expect(field).toHaveAttribute('data-valid', '');
		expect(field).not.toHaveAttribute('data-invalid');
		expect(field).toHaveAttribute('data-touched', '');
		expect(field).toHaveAttribute('data-dirty', '');
	});

	it('should keep a nested field with an isolated state from taking over the outer field [ngfld-60]', async () => {
		const { fixture } = await render(
			`<div brnField>
				<label data-testid="outer-label" id="outer-label" brnFieldLabel>Outer</label>
				<input data-testid="outer-control" id="outer-control" brnFieldControl />
				<div brnField>
					<label data-testid="inner-label" id="inner-label" brnFieldLabel>Inner</label>
					<input data-testid="inner-control" id="inner-control" brnFieldControl />
				</div>
			</div>`,
			{ imports },
		);
		await fixture.whenStable();
		expect(screen.getByTestId('outer-label')).toHaveAttribute('for', 'outer-control');
		expect(screen.getByTestId('outer-control')).toHaveAttribute('aria-labelledby', 'outer-label');
		expect(screen.getByTestId('inner-label')).toHaveAttribute('for', 'inner-control');
		expect(screen.getByTestId('inner-control')).toHaveAttribute('aria-labelledby', 'inner-label');
	});

	it('should forward an id to a label composed as a host directive and expose its resolved for [ngfld-62]', async () => {
		const { container, fixture } = await render(
			`<div brnField>
				<label brnTestLabel id="custom-label">Name</label>
				<input id="name" brnFieldControl />
			</div>`,
			{ imports },
		);
		await fixture.whenStable();
		const label = container.querySelector('label');
		expect(label).toHaveAttribute('id', 'custom-label');
		expect(label).toHaveAttribute('for', 'name');
		expect(label).toHaveAttribute('data-for', 'name');
		expect(container.querySelector('input')).toHaveAttribute('aria-labelledby', 'custom-label');
	});

	it('should label a non-form element that composes the form control as a host directive [ngfld-63]', async () => {
		const { container, fixture } = await render(
			`<div brnField [disabled]="true">
				<label id="label" brnFieldLabel>Field</label>
				<brn-test-combobox />
				<span id="hint" brnFieldDescription>Hint</span>
			</div>`,
			{ imports },
		);
		await fixture.whenStable();
		const combobox = screen.getByRole('combobox');
		expect(combobox.id).toBe('brn-test-combobox-0');
		expect(container.querySelector('label')).toHaveAttribute('for', combobox.id);
		expect(combobox).toHaveAttribute('aria-labelledby', 'label');
		expect(combobox).toHaveAttribute('aria-describedby', 'hint');
		expect(combobox).not.toHaveAttribute('disabled');
	});

	it('should let a control register its id manually and read labels and descriptions from the injected state [ngfld-64]', async () => {
		const { container, fixture, rerender } = await render(
			`<div brnField>
				<label id="label" brnFieldLabel>Field</label>
				@if (show) {
					<brn-test-custom-control controlId="surface" />
				}
				<span id="hint" brnFieldDescription>Hint</span>
			</div>`,
			{ imports, componentProperties: { show: true } },
		);
		await fixture.whenStable();
		const label = container.querySelector('label');
		const surface = screen.getByRole('textbox');
		expect(label).toHaveAttribute('for', 'surface');
		expect(surface).toHaveAttribute('aria-labelledby', 'label');
		expect(surface).toHaveAttribute('aria-describedby', 'hint');

		await rerender({ componentProperties: { show: false } });
		await fixture.whenStable();
		expect(label).not.toHaveAttribute('for');
	});

	it('should provide no form field state to a control outside of a form field [ngfld-65]', async () => {
		const { fixture } = await render(`<brn-test-custom-control controlId="surface" />`, { imports });
		await fixture.whenStable();
		const surface = screen.getByRole('textbox');
		expect(surface).toHaveAttribute('id', 'surface');
		expect(surface).not.toHaveAttribute('aria-labelledby');
		expect(surface).not.toHaveAttribute('aria-describedby');
	});
});
