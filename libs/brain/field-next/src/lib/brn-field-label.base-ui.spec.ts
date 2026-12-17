import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports } from '../index';

const imports = [...BrnFieldImports];

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			@if (first()) {
				<input brnFieldControl id="a" />
			}
			@if (second()) {
				<input brnFieldControl id="b" />
			}
			<label brnFieldLabel data-testid="label">Label</label>
		</div>
	`,
})
class Fields {
	public readonly first = signal(true);
	public readonly second = signal(true);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<input brnFieldControl />
			<label brnFieldLabel [id]="id()">Label</label>
		</div>
	`,
})
class TestLabel {
	public readonly id = signal('first');
}

function spyOnConsoleError() {
	return vi
		.spyOn(console, 'error')
		.mockName('console.error')
		.mockImplementation(() => undefined);
}

describe('BrnFieldLabel, Base UI FieldLabel', () => {
	it('should set htmlFor referencing the control automatically [fld-68]', async () => {
		await render(
			`<div brnField data-testid="field">
				<input brnFieldControl />
				<label brnFieldLabel data-testid="label">Label</label>
			</div>`,
			{ imports },
		);
		expect(screen.getByRole('textbox').id).not.toBe('');
		expect(screen.getByTestId('label')).toHaveAttribute('for', screen.getByRole('textbox').id);
	});

	it('when nativeLabel={false}, clicking focuses the associated control [fld-69]', async () => {
		const user = userEvent.setup();
		await render(
			`<div brnField>
				<input brnFieldControl data-testid="control" />
				<div brnFieldLabel nativeLabel="false" data-testid="label">Label</div>
			</div>`,
			{ imports },
		);
		const label = screen.getByTestId('label');
		const control = screen.getByTestId('control');
		expect(label).not.toHaveAttribute('for');
		await user.click(label);
		expect(control).toHaveFocus();
	});

	describe('control selection', () => {
		it('keeps the selected control id when another control unmounts [fld-70]', async () => {
			const view = await render(Fields);
			expect(screen.getByTestId('label')).toHaveAttribute('for', 'a');
			view.fixture.componentInstance.second.set(false);
			await view.fixture.whenStable();
			expect(document.getElementById('b')).toBeNull();
			expect(screen.getByTestId('label')).toHaveAttribute('for', 'a');
		});

		it('falls over to the remaining control when the selected one unmounts [fld-71]', async () => {
			const view = await render(Fields);
			expect(screen.getByTestId('label')).toHaveAttribute('for', 'a');
			view.fixture.componentInstance.first.set(false);
			await view.fixture.whenStable();
			expect(document.getElementById('a')).toBeNull();
			expect(screen.getByTestId('label')).toHaveAttribute('for', 'b');
		});
	});

	it('reflects the disabled state from Field.Item [fld-72]', async () => {
		await render(
			`<div brnField>
				<div brnFieldItem disabled>
					<label brnFieldLabel data-testid="label">Label</label>
				</div>
			</div>`,
			{ imports },
		);
		expect(screen.getByTestId('label')).toHaveAttribute('data-disabled');
	});

	describe('dev warnings', () => {
		it('does not warn by default [fld-73]', async () => {
			const errorSpy = spyOnConsoleError();
			try {
				const view = await render(
					`<div brnField>
						<input brnFieldControl />
						<label brnFieldLabel>Label</label>
					</div>`,
					{ imports },
				);
				await view.fixture.whenStable();
				expect(errorSpy).not.toHaveBeenCalled();
			} finally {
				errorSpy.mockRestore();
			}
		});

		it('errors if nativeLabel=true but ref is not a label [fld-75]', async () => {
			const errorSpy = spyOnConsoleError();
			try {
				const view = await render(
					`<div brnField>
						<input brnFieldControl />
						<div brnFieldLabel nativeLabel>Label</div>
					</div>`,
					{ imports },
				);
				await view.fixture.whenStable();
				expect(errorSpy).toHaveBeenCalledTimes(1);
				expect(errorSpy).toHaveBeenCalledWith(
					expect.stringContaining(
						'brnFieldLabel expected a <label> element because `nativeLabel` is true. ' +
							'A non-<label> has no native label association, so `for` will not work. ' +
							'Use a <label>, or set `nativeLabel` to false.',
					),
				);
			} finally {
				errorSpy.mockRestore();
			}
		});

		it('errors if nativeLabel=false but ref is a label [fld-76]', async () => {
			const errorSpy = spyOnConsoleError();
			try {
				const view = await render(
					`<div brnField>
						<input brnFieldControl />
						<label brnFieldLabel [nativeLabel]="false">Label</label>
					</div>`,
					{ imports },
				);
				await view.fixture.whenStable();
				expect(errorSpy).toHaveBeenCalledTimes(1);
				expect(errorSpy).toHaveBeenCalledWith(
					expect.stringContaining(
						'brnFieldLabel expected a non-<label> element because `nativeLabel` is false. ' +
							'A <label> keeps its native behaviour, which can cause unexpected pointer behaviour. ' +
							'Use a non-<label>, or set `nativeLabel` to true.',
					),
				);
			} finally {
				errorSpy.mockRestore();
			}
		});
	});

	describe('prop: id', () => {
		it('labels the control with the new id when the id changes [fld-80]', async () => {
			const view = await render(TestLabel);
			expect(screen.getByRole('textbox')).toHaveAttribute('aria-labelledby', 'first');
			view.fixture.componentInstance.id.set('second');
			await view.fixture.whenStable();
			expect(screen.getByText('Label')).toHaveAttribute('id', 'second');
			expect(screen.getByRole('textbox')).toHaveAttribute('aria-labelledby', 'second');
		});
	});
});
