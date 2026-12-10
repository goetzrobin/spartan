import { Directive, ElementRef, inject, type OnInit } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnInputImports } from '../index';

@Directive({ selector: '[brnTestAutoFocus]' })
class AutoFocus implements OnInit {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	ngOnInit(): void {
		this._element.focus();
	}
}

const imports = [...BrnFieldImports, ...BrnInputImports];

function change(control: HTMLElement, value: string): void {
	fireEvent.input(control, { target: { value } });
}

describe('BrnInput, Base UI Input', () => {
	describe('Field integration', () => {
		it('is labeled by Field.Label [inp-2]', async () => {
			await render(
				`<div brnField>
					<label brnFieldLabel>Label</label>
					<input brnInput />
				</div>`,
				{ imports },
			);
			const input = document.querySelector('input') as HTMLInputElement;
			expect(input.id).not.toBe('');
			expect(screen.getByText('Label')).toHaveAttribute('for', input.id);
		});

		it('reflects the focused, filled, dirty and touched state [inp-3]', async () => {
			const view = await render(`<div brnField><input brnInput data-testid="control" /></div>`, { imports });
			const input = screen.getByTestId('control');
			expect(input).not.toHaveAttribute('data-focused');
			expect(input).not.toHaveAttribute('data-filled');
			expect(input).not.toHaveAttribute('data-dirty');
			input.focus();
			await view.fixture.whenStable();
			expect(input).toHaveAttribute('data-focused');
			change(input, 'a');
			expect(input).toHaveAttribute('data-filled');
			expect(input).toHaveAttribute('data-dirty');
			expect(input).not.toHaveAttribute('data-touched');
			input.blur();
			await view.fixture.whenStable();
			expect(input).not.toHaveAttribute('data-focused');
			expect(input).toHaveAttribute('data-touched');
		});

		it('is focused when it mounts with autoFocus [inp-4]', async () => {
			const view = await render(`<div brnField><input brnInput brnTestAutoFocus data-testid="control" /></div>`, {
				imports: [...imports, AutoFocus],
			});
			await view.fixture.whenStable();
			expect(screen.getByTestId('control')).toHaveFocus();
			expect(screen.getByTestId('control')).toHaveAttribute('data-focused');
		});

		it('reflects the validity [inp-5]', async () => {
			await render(`<div brnField validationMode="onChange"><input brnInput required data-testid="control" /></div>`, {
				imports,
			});
			const input = screen.getByTestId('control');
			change(input, 'a');
			expect(input).toHaveAttribute('data-valid');
			change(input, '');
			expect(input).toHaveAttribute('data-invalid');
			expect(input).not.toHaveAttribute('data-valid');
		});

		it('calls onValueChange with the new value [inp-6]', async () => {
			const onValueChange = vi.fn();
			await render(`<div brnField><input brnInput (valueChange)="onValueChange($event)" /></div>`, {
				imports,
				componentProperties: { onValueChange },
			});
			change(document.querySelector('input') as HTMLInputElement, 'a');
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0]?.[0]).toBe('a');
		});

		it('is disabled by Field.Root [inp-7]', async () => {
			await render(`<div brnField disabled><input brnInput data-testid="control" /></div>`, { imports });
			const input = screen.getByTestId('control');
			expect(input).toBeDisabled();
			expect(input).toHaveAttribute('data-disabled');
		});
	});
});
