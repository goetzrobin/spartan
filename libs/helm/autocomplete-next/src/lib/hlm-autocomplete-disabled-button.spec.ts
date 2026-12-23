import { signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmButtonImports as HlmButtonNextImports } from '@spartan-ng/helm/button-next';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { render, screen } from '@testing-library/angular';
import { HlmAutocompleteImports } from '../index';

const parts = [...HlmAutocompleteImports];
const kinds = [
	{ name: 'no button', button: '', from: [] },
	{ name: 'button', button: 'hlmBtn', from: [...HlmButtonImports] },
	{ name: 'button-next', button: 'hlmBtn', from: [...HlmButtonNextImports] },
	{ name: 'input group button', button: 'hlmInputGroupButton', from: [...HlmInputGroupImports] },
];

async function shown(
	{ button, from }: Pick<(typeof kinds)[number], 'button' | 'from'>,
	order: string,
	off: boolean,
	properties: object = {},
) {
	const disabled = signal(off);
	const { fixture } = await render(
		`<div hlmAutocomplete [disabled]="disabled()">
			<input hlmAutocompleteInput />
			<button ${button} hlmAutocompleteTrigger>Open</button>
			<button ${button} hlmAutocompleteClear>Clear</button>
		</div>`,
		{
			imports: order === 'button first' ? [...from, ...parts] : [...parts, ...from],
			componentProperties: { disabled, ...properties },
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
		it.each(kinds)('marks them as disabled from the start and later: $name', async (kind) => {
			const { disabled, fixture } = await shown(kind, order, true);
			for (const name of ['Open', 'Clear']) expect(marks(name), name).toEqual(['disabled', 'data-disabled']);
			disabled.set(false);
			await fixture.whenStable();
			for (const name of ['Open', 'Clear']) expect(marks(name), name).toEqual([]);
			disabled.set(true);
			await fixture.whenStable();
			for (const name of ['Open', 'Clear']) expect(marks(name), name).toEqual(['disabled', 'data-disabled']);
		});

		it.each(kinds)('leaves them out of the tab order: $name', async (kind) => {
			await shown(kind, order, false);
			for (const name of ['Open', 'Clear']) expect(screen.getByText(name), name).toHaveAttribute('tabindex', '-1');
		});

		it.each(kinds)('keeps a tabindex the app gives the clear button: $name', async ({ button, from }) => {
			await shown({ button: `${button} tabindex="0"`, from }, order, false);
			expect(screen.getByText('Clear')).toHaveAttribute('tabindex', '0');
		});

		it.each(kinds)('follows a tabindex the app binds on the clear button: $name', async ({ button, from }) => {
			const index = signal(0);
			const { fixture } = await shown({ button: `${button} [tabindex]="index()"`, from }, order, false, { index });
			expect(screen.getByText('Clear')).toHaveAttribute('tabindex', '0');
			index.set(-1);
			await fixture.whenStable();
			expect(screen.getByText('Clear')).toHaveAttribute('tabindex', '-1');
		});

		it.each(kinds)('keeps the role of a trigger with the input inside the popup: $name', async ({ button, from }) => {
			const { fixture } = await render(
				`<div hlmAutocomplete>
					<button ${button} hlmAutocompleteTrigger>Open</button>
					<div hlmAutocompleteContent *hlmAutocompletePortal><input hlmAutocompleteInput /></div>
				</div>`,
				{ imports: order === 'button first' ? [...from, ...parts] : [...parts, ...from] },
			);
			await fixture.whenStable();
			expect(screen.getByText('Open')).toHaveAttribute('role', 'combobox');
			expect(screen.getByText('Open')).toHaveAttribute('tabindex', '0');
		});
	});
});
