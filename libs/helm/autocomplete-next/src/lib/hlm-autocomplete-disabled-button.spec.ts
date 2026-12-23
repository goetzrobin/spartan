import { signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { render, screen } from '@testing-library/angular';
import { HlmAutocompleteImports } from '../index';

const parts = [...HlmAutocompleteImports];
const buttons = [...HlmButtonImports, ...HlmInputGroupImports];

async function shown(button: string, order: string, off: boolean) {
	const disabled = signal(off);
	const { fixture } = await render(
		`<div hlmAutocomplete [disabled]="disabled()">
			<input hlmAutocompleteInput />
			<button ${button} hlmAutocompleteTrigger>Open</button>
			<button ${button} hlmAutocompleteClear>Clear</button>
		</div>`,
		{
			imports: order === 'button first' ? [...buttons, ...parts] : [...parts, ...buttons],
			componentProperties: { disabled },
		},
	);
	await fixture.whenStable();
	return { disabled, fixture };
}

const marks = (name: string): string[] => {
	const element = screen.getByText(name);
	return ['disabled', 'data-disabled'].filter((mark) => element.hasAttribute(mark));
};

describe('the buttons of a disabled autocomplete that are also buttons of the library', () => {
	describe.each(['button first', 'part first'])('%s in the imports', (order) => {
		it.each(['', 'hlmBtn', 'hlmInputGroupButton'])(
			'marks them as disabled from the start and later: %s',
			async (button) => {
				const { disabled, fixture } = await shown(button, order, true);
				for (const name of ['Open', 'Clear']) expect(marks(name), name).toEqual(['disabled', 'data-disabled']);
				disabled.set(false);
				await fixture.whenStable();
				for (const name of ['Open', 'Clear']) expect(marks(name), name).toEqual([]);
				disabled.set(true);
				await fixture.whenStable();
				for (const name of ['Open', 'Clear']) expect(marks(name), name).toEqual(['disabled', 'data-disabled']);
			},
		);

		it.each(['', 'hlmBtn', 'hlmInputGroupButton'])('leaves them out of the tab order: %s', async (button) => {
			await shown(button, order, false);
			for (const name of ['Open', 'Clear']) expect(screen.getByText(name), name).toHaveAttribute('tabindex', '-1');
		});

		it('keeps a tabindex the app wrote on the clear button', async () => {
			await shown('hlmBtn tabindex="0"', order, false);
			expect(screen.getByText('Clear')).toHaveAttribute('tabindex', '0');
		});
	});
});
