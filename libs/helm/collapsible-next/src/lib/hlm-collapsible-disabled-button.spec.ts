import { signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmButtonImports as HlmButtonNextImports } from '@spartan-ng/helm/button-next';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { render, screen } from '@testing-library/angular';
import { HlmCollapsibleImports } from '../index';

const parts = [...HlmCollapsibleImports];
const kinds = [
	{ name: 'no button', button: '', from: [] },
	{ name: 'button', button: 'hlmBtn', from: [...HlmButtonImports] },
	{ name: 'button-next', button: 'hlmBtn', from: [...HlmButtonNextImports] },
	{ name: 'input group button', button: 'hlmInputGroupButton', from: [...HlmInputGroupImports] },
];

async function shown({ button, from }: Pick<(typeof kinds)[number], 'button' | 'from'>, order: string, off: boolean) {
	const disabled = signal(off);
	const { fixture } = await render(
		`<hlm-collapsible [disabled]="disabled()">
			<button ${button} hlmCollapsibleTrigger>Open</button>
		</hlm-collapsible>`,
		{
			imports: order === 'button first' ? [...from, ...parts] : [...parts, ...from],
			componentProperties: { disabled },
		},
	);
	await fixture.whenStable();
	return { disabled, fixture };
}

const marks = (name: string): string[] => {
	const element = screen.getByRole('button', { name, hidden: true });
	return ['disabled', 'data-disabled'].filter((mark) => element.hasAttribute(mark));
};

describe('the trigger of a disabled collapsible that is also a button of the library', () => {
	describe.each(['button first', 'part first'])('%s in the imports', (order) => {
		it.each(kinds)('marks them as disabled from the start and later: $name', async (kind) => {
			const { disabled, fixture } = await shown(kind, order, true);
			for (const name of ['Open']) expect(marks(name), name).toEqual(['disabled', 'data-disabled']);
			disabled.set(false);
			await fixture.whenStable();
			for (const name of ['Open']) expect(marks(name), name).toEqual([]);
			disabled.set(true);
			await fixture.whenStable();
			for (const name of ['Open']) expect(marks(name), name).toEqual(['disabled', 'data-disabled']);
		});
	});
});
