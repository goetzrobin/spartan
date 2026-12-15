import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnField as BrnField1x, BrnFieldControlDescribedBy } from '@spartan-ng/brain/field';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { BrnInput as BrnInput1x } from '@spartan-ng/brain/input';
import { BrnLabel } from '@spartan-ng/brain/label';
import { render, screen } from '@testing-library/angular';
import '@testing-library/jest-dom/vitest';
import { ColorPicker } from './described-by.after';
import { ColorPicker as ColorPicker1x } from './described-by.before';
import { Stepper } from './label-target.after';
import { Stepper as Stepper1x } from './label-target.before';
import { ServerError } from './own-message.after';
import { ServerError as ServerError1x } from './own-message.before';
import { Hint } from './register-description.after';
import { Hint as Hint1x } from './register-description.before';
import { FieldMessage } from './register-error.after';
import { FieldMessage as FieldMessage1x } from './register-error.before';

const FIELD_1X = [BrnField1x, BrnInput1x, BrnFieldControlDescribedBy, BrnLabel, ReactiveFormsModule];
const FIELD_2X = [BrnFieldImports, ReactiveFormsModule];

class State {
	public readonly id = signal('first');
	public readonly rendered = signal(true);
	public readonly message = signal<string | null>(null);
	public readonly control = new FormControl('', [Validators.required]);
}

@Component({
	imports: [FIELD_1X, Hint1x],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<input brnInput brnFieldControlDescribedBy [formControl]="control" />
			@if (rendered()) {
				<p spartanHint [id]="id()">Hint</p>
			}
		</div>
	`,
})
class HintHost1x extends State {}

@Component({
	imports: [FIELD_2X, Hint],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<input brnFieldControl [formControl]="control" />
			@if (rendered()) {
				<p spartanHint [id]="id()">Hint</p>
			}
		</div>
	`,
})
class HintHost2x extends State {}

@Component({
	imports: [FIELD_1X, FieldMessage1x],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<input brnInput brnFieldControlDescribedBy [formControl]="control" />
			@if (rendered()) {
				<spartan-error class="mine" [id]="id()" validator="required">Required</spartan-error>
			}
		</div>
	`,
})
class ErrorHost1x extends State {}

@Component({
	imports: [FIELD_2X, FieldMessage],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur">
			<input brnFieldControl [formControl]="control" />
			@if (rendered()) {
				<spartan-error class="mine" [id]="id()" validator="required">Required</spartan-error>
			}
		</div>
	`,
})
class ErrorHost2x extends State {}

@Component({
	imports: [FIELD_1X, ServerError1x],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<input brnInput brnFieldControlDescribedBy [formControl]="control" />
			@if (rendered()) {
				<p spartanServerError [id]="id()" [message]="message()"></p>
			}
		</div>
	`,
})
class ServerHost1x extends State {}

@Component({
	imports: [FIELD_2X, ServerError],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<input brnFieldControl [formControl]="control" />
			@if (rendered()) {
				<p spartanServerError [id]="id()" [message]="message()"></p>
			}
		</div>
	`,
})
class ServerHost2x extends State {}

@Component({
	imports: [FIELD_1X, Hint1x, ColorPicker1x],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<spartan-color-picker aria-describedby="own" />
			@if (rendered()) {
				<p spartanHint [id]="id()">Hint</p>
			}
		</div>
	`,
})
class PickerHost1x extends State {}

@Component({
	imports: [FIELD_2X, Hint, ColorPicker],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<spartan-color-picker aria-describedby="own" />
			@if (rendered()) {
				<p spartanHint [id]="id()">Hint</p>
			}
		</div>
	`,
})
class PickerHost2x extends State {}

@Component({
	imports: [FIELD_1X, Stepper1x],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<label brnLabel>Amount</label>
			@if (rendered()) {
				<spartan-stepper [inputId]="id()" />
			}
		</div>
	`,
})
class StepperHost1x extends State {}

@Component({
	imports: [FIELD_2X, Stepper],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<label brnFieldLabel>Amount</label>
			@if (rendered()) {
				<spartan-stepper [inputId]="id()" />
			}
		</div>
	`,
})
class StepperHost2x extends State {}

async function settle(fixture: ComponentFixture<State>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
	fixture.detectChanges();
}

describe('the published examples of the 1.x field migration', () => {
	describe.each([
		['before', HintHost1x],
		['after', HintHost2x],
	])('register-description, %s', (_, host) => {
		it('describes the control, follows its id and leaves with it', async () => {
			const { fixture } = await render<State>(host);
			await settle(fixture);
			expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'first');
			expect(screen.getByText('Hint')).toHaveAttribute('id', 'first');
			expect(screen.getByText('Hint')).toHaveClass('spartan-hint');

			fixture.componentInstance.id.set('second');
			await settle(fixture);
			expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'second');
			expect(screen.getByText('Hint')).toHaveAttribute('id', 'second');

			fixture.componentInstance.rendered.set(false);
			await settle(fixture);
			expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');
		});
	});

	describe.each([
		['before', ErrorHost1x],
		['after', ErrorHost2x],
	])('register-error, %s', (_, host) => {
		it('describes the control while it shows, follows its id and leaves with it', async () => {
			const { fixture, container } = await render<State>(host);
			await settle(fixture);
			expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');
			expect(screen.queryByRole('alert')).toBeNull();

			fixture.componentInstance.control.markAsTouched();
			await settle(fixture);
			expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'first');
			expect(screen.getByRole('alert')).toHaveAttribute('id', 'first');
			expect(screen.getByRole('alert')).toHaveTextContent('Required');
			expect(screen.getByRole('alert')).toHaveClass('spartan-error', 'mine');
			expect(container.querySelectorAll('#first')).toHaveLength(1);

			fixture.componentInstance.id.set('second');
			await settle(fixture);
			expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'second');

			fixture.componentInstance.rendered.set(false);
			await settle(fixture);
			expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');
		});
	});

	describe.each([
		['before', PickerHost1x],
		['after', PickerHost2x],
	])('described-by, %s', (_, host) => {
		it('adds the ids of the field to its own, and follows them', async () => {
			const { fixture } = await render<State>(host);
			await settle(fixture);
			expect(screen.getByRole('button')).toHaveAttribute('aria-describedby', 'own first');

			fixture.componentInstance.id.set('second');
			await settle(fixture);
			expect(screen.getByRole('button')).toHaveAttribute('aria-describedby', 'own second');

			fixture.componentInstance.rendered.set(false);
			await settle(fixture);
			expect(screen.getByRole('button')).toHaveAttribute('aria-describedby', 'own');
		});
	});

	describe.each([
		['before', StepperHost1x],
		['after', StepperHost2x],
	])('label-target, %s', (_, host) => {
		it('gives the label its id, follows it and leaves with it', async () => {
			const { fixture } = await render<State>(host);
			await settle(fixture);
			expect(screen.getByText('Amount')).toHaveAttribute('for', 'first-button');
			expect(screen.getByRole('button', { name: 'Amount' })).toHaveAttribute('id', 'first-button');

			fixture.componentInstance.id.set('second');
			await settle(fixture);
			expect(screen.getByText('Amount')).toHaveAttribute('for', 'second-button');

			fixture.componentInstance.rendered.set(false);
			await settle(fixture);
			expect(screen.getByText('Amount')).not.toHaveAttribute('for');
		});
	});

	describe.each([
		['before', ServerHost1x],
		['after', ServerHost2x],
	])('own-message, %s', (_, host) => {
		it('describes the control while it is shown, follows its id and leaves with it', async () => {
			const { fixture } = await render<State>(host);
			await settle(fixture);
			expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');

			fixture.componentInstance.message.set('Taken');
			await settle(fixture);
			expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'first');
			expect(screen.getByRole('alert')).toHaveTextContent('Taken');

			fixture.componentInstance.id.set('second');
			await settle(fixture);
			expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'second');

			fixture.componentInstance.message.set(null);
			await settle(fixture);
			expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');

			fixture.componentInstance.message.set('Taken');
			fixture.componentInstance.rendered.set(false);
			await settle(fixture);
			expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');
		});
	});
});
