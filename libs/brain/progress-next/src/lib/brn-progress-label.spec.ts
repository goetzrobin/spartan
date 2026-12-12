import { render } from '@testing-library/angular';
import { imports } from './brn-progress-testing.test';

describe('BrnProgressLabel', () => {
	it('updates and clears the progress bar label association [prg-6, ngprg-49]', async () => {
		const view = await render(
			`<brn-progress [value]="40">
				@if (showLabel) {
					<brn-progress-label [id]="labelId">Upload progress</brn-progress-label>
				}
			</brn-progress>`,
			{ imports, componentProperties: { labelId: 'label-a', showLabel: true } },
		);
		const progressbar = view.getByRole('progressbar');
		expect(progressbar).toHaveAttribute('aria-labelledby', 'label-a');
		expect(view.getByText('Upload progress')).toHaveAttribute('id', 'label-a');

		await view.rerender({ componentProperties: { labelId: 'label-b' }, partialUpdate: true });
		view.detectChanges();
		expect(progressbar).toHaveAttribute('aria-labelledby', 'label-b');

		await view.rerender({ componentProperties: { showLabel: false }, partialUpdate: true });
		view.detectChanges();
		expect(progressbar).not.toHaveAttribute('aria-labelledby');
	});

	it.each(['brn-progress-label', 'brn-progress-value', 'brn-progress-track', 'brn-progress-indicator'])(
		'throws a descriptive error when %s is rendered outside brn-progress [prg-7]',
		async (part) => {
			await expect(render(`<${part} />`, { imports })).rejects.toThrow(
				'BrnProgress is missing. Progress parts must be placed within brn-progress.',
			);
		},
	);

	it('should set the id attribute [ngprg-7]', async () => {
		const view = await render(
			`<div brnProgress value="50"><label brnProgressLabel data-testid="label">Label</label></div>`,
			{ imports },
		);
		expect(view.getByTestId('label').id).toMatch(/^brn-progress-label-/);
	});

	it('should set the for attribute to the progress id when directive is applied to a label [ngprg-8]', async () => {
		const view = await render(
			`<div brnProgress data-testid="progress" value="50"><label brnProgressLabel data-testid="label">Label</label></div>`,
			{ imports },
		);
		const progress = view.getByTestId('progress');
		expect(progress.id).not.toBe('');
		expect((view.getByTestId('label') as HTMLLabelElement).htmlFor).toBe(progress.id);
	});

	it('should not set the for attribute when directive is not applied to a label [ngprg-9]', async () => {
		const view = await render(
			`<div brnProgress value="50"><span brnProgressLabel data-testid="label">Label</span></div>`,
			{ imports },
		);
		expect(view.getByTestId('label')).not.toHaveAttribute('for');
		expect(view.getByTestId('label')).toHaveAttribute('role', 'presentation');
	});

	it('should not set aria-labelledby when no label is present [ngprg-48]', async () => {
		const view = await render(`<div brnProgress value="50" data-testid="progress"></div>`, { imports });
		expect(view.getByTestId('progress')).not.toHaveAttribute('aria-labelledby');
	});

	it('keeps an aria-labelledby written by hand, with and without a label part', async () => {
		const view = await render(
			`<h2 id="heading">Loading</h2>
			<div brnProgress value="50" aria-labelledby="heading" data-testid="bare"></div>
			<div brnProgress value="50" aria-labelledby="heading" data-testid="labelled">
				<span brnProgressLabel>Inner</span>
			</div>`,
			{ imports },
		);
		expect(view.getByTestId('bare')).toHaveAttribute('aria-labelledby', 'heading');
		expect(view.getByTestId('labelled')).toHaveAttribute('aria-labelledby', 'heading');
	});

	it('follows the newer of two labels, and keeps it when the older one is removed', async () => {
		const view = await render(
			`<div brnProgress value="50" data-testid="progress">
				@if (showFirst) {
					<span brnProgressLabel id="first">First</span>
				}
				@if (showSecond) {
					<span brnProgressLabel id="second">Second</span>
				}
			</div>`,
			{ imports, componentProperties: { showFirst: true, showSecond: true } },
		);
		const progress = view.getByTestId('progress');
		expect(progress).toHaveAttribute('aria-labelledby', 'second');

		await view.rerender({ componentProperties: { showFirst: false }, partialUpdate: true });
		view.detectChanges();
		expect(progress).toHaveAttribute('aria-labelledby', 'second');

		await view.rerender({ componentProperties: { showSecond: false }, partialUpdate: true });
		view.detectChanges();
		expect(progress).not.toHaveAttribute('aria-labelledby');
	});
});
