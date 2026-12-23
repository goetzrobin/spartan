import { signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { render, screen } from '@testing-library/angular';
import { HlmSelectImports } from '../index';

const parts = [...HlmSelectImports];
const buttons = [...HlmButtonImports, ...HlmInputGroupImports];

async function shown(button: string, order: string, off: boolean) {
	const disabled = signal(off);
	const { fixture } = await render(
		`<hlm-select [disabled]="disabled()">
			<button ${button} hlmSelectTrigger aria-label="Open">x</button>
		</hlm-select>`,
		{
			imports: order === 'button first' ? [...buttons, ...parts] : [...parts, ...buttons],
			componentProperties: { disabled },
		},
	);
	await fixture.whenStable();
	return { disabled, fixture };
}

const marks = (name: string): string[] => {
	const element = screen.getByRole('combobox', { name });
	return ['disabled', 'data-disabled'].filter((mark) => element.hasAttribute(mark));
};

describe('the trigger of a disabled select that is also a button of the library', () => {
	describe.each(['button first', 'part first'])('%s in the imports', (order) => {
		it.each(['', 'hlmBtn', 'hlmInputGroupButton'])(
			'marks them as disabled from the start and later: %s',
			async (button) => {
				const { disabled, fixture } = await shown(button, order, true);
				for (const name of ['Open']) expect(marks(name), name).toEqual(['disabled', 'data-disabled']);
				disabled.set(false);
				await fixture.whenStable();
				for (const name of ['Open']) expect(marks(name), name).toEqual([]);
				disabled.set(true);
				await fixture.whenStable();
				for (const name of ['Open']) expect(marks(name), name).toEqual(['disabled', 'data-disabled']);
			},
		);
	});
});
