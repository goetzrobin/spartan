import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnField, BrnFieldImports } from '../index';

function email(): FormControl<string | null> {
	return new FormControl('', { validators: Validators.required });
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm [validationMode]="mode()">
			<div brnField>
				<input brnFieldControl [formControl]="control" />
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class DirectiveHost {
	public readonly mode = signal<'onSubmit' | 'onBlur'>('onSubmit');
	public readonly control = email();
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm [validationMode]="mode()" [formGroup]="group()">
			<div brnField>
				<input brnFieldControl formControlName="email" />
			</div>
			<button type="submit">Submit</button>
			<button type="button" (click)="group().markAllAsTouched()">Touch all</button>
		</form>
	`,
})
class NameHost {
	public readonly mode = signal<'onSubmit' | 'onBlur'>('onSubmit');
	public readonly group = signal(new FormGroup({ email: email() }));
	public get control(): FormControl<string | null> {
		return this.group().controls.email;
	}
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="$event.preventDefault()">
			<div brnField>
				<input brnFieldControl [formControl]="first" />
				<input brnFieldControl [formControl]="second" />
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class TwoBindingsHost {
	public readonly first = email();
	public readonly second = email();
}

type Host = DirectiveHost | NameHost;
type View = Awaited<ReturnType<typeof render<Host>>>;

async function settle(view: View): Promise<void> {
	view.fixture.componentRef.changeDetectorRef.markForCheck();
	view.fixture.detectChanges();
	await view.fixture.whenStable();
}

const HOSTS = [
	['[formControl]', DirectiveHost],
	['formControlName', NameHost],
] as const;

describe.each(HOSTS)('a field bound through %s', (_name, host) => {
	it('clears its error after the value is set without an event and change detection runs', async () => {
		const view: View = await render<Host>(host);
		const input = screen.getByRole('textbox');
		fireEvent.click(screen.getByText('Submit'));
		await view.fixture.whenStable();
		expect(input).toHaveAttribute('aria-invalid', 'true');

		view.fixture.componentInstance.control.setValue('a@b.c', { emitEvent: false });
		await settle(view);
		expect(input).not.toHaveAttribute('aria-invalid');
	});

	it('shows its error on blur mode after it is touched without an event and change detection runs', async () => {
		const view: View = await render<Host>(host);
		view.fixture.componentInstance.mode.set('onBlur');
		await view.fixture.whenStable();
		const input = screen.getByRole('textbox');
		expect(input).not.toHaveAttribute('aria-invalid');

		view.fixture.componentInstance.control.markAsTouched({ emitEvent: false });
		await settle(view);
		expect(input).toHaveAttribute('aria-invalid', 'true');
	});
});

describe('an OnPush form whose button marks every control touched', () => {
	it('shows the error without an explicit change detection call', async () => {
		const view = await render(NameHost, { autoDetectChanges: true });
		view.fixture.componentInstance.mode.set('onBlur');
		await view.fixture.whenStable();
		fireEvent.click(screen.getByText('Touch all'));
		await view.fixture.whenStable();
		expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
	});
});

describe('a FormControl moved into a new [formGroup]', () => {
	it('hides its errors when the new group is reset', async () => {
		const view = await render(NameHost);
		const input = screen.getByRole('textbox');
		const control = view.fixture.componentInstance.control;
		view.fixture.debugElement
			.query((node) => node.providerTokens.includes(BrnField))
			.injector.get(BrnField)
			.validateNow();
		await view.fixture.whenStable();
		expect(input).toHaveAttribute('aria-invalid', 'true');

		const next = new FormGroup({ email: control });
		view.fixture.componentInstance.group.set(next);
		await view.fixture.whenStable();
		next.reset();
		await view.fixture.whenStable();
		expect(input).not.toHaveAttribute('aria-invalid');
	});
});

describe('a field with two live forms bindings', () => {
	it('keeps its source with the binding that holds it through change detection and a submit', async () => {
		const view = await render(TwoBindingsHost);
		const field = view.fixture.debugElement
			.query((node) => node.providerTokens.includes(BrnField))
			.injector.get(BrnField);
		const owner = (): unknown => {
			const state = field.state();
			return state.kind === 'destroyed' || state.source.kind === 'native' ? null : state.source;
		};
		const held = owner();
		expect(held).not.toBeNull();

		for (let pass = 0; pass < 3; pass++) {
			view.fixture.componentRef.changeDetectorRef.markForCheck();
			view.fixture.detectChanges();
			expect(owner()).toBe(held);
		}
		fireEvent.submit(screen.getByText('Submit').closest('form') ?? document.body);
		await view.fixture.whenStable();
		view.fixture.componentInstance.first.markAsTouched();
		await view.fixture.whenStable();
		expect((owner() as { by: string } | null)?.by).toBe((held as { by: string }).by);
	});
});
