import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmAutocompleteImports } from '../index';

@Component({
	imports: [HlmAutocompleteImports, HlmInputGroupImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmAutocomplete defaultValue="Apple" [disabled]="disabled()">
			<div hlmAutocompleteInputGroup>
				<input hlmAutocompleteInput aria-label="Fruit" />
				<hlm-input-group-addon align="inline-end">
					<button hlmAutocompleteClear aria-label="Clear" class="own-class">×</button>
				</hlm-input-group-addon>
			</div>
		</div>
	`,
})
class ClearHost {
	public readonly disabled = signal(false);
}

async function clearButton(disabled: boolean): Promise<HTMLButtonElement> {
	const fixture = TestBed.createComponent(ClearHost);
	fixture.componentInstance.disabled.set(disabled);
	await fixture.whenStable();
	const button = (fixture.nativeElement as HTMLElement).querySelector('button');
	if (button === null) throw new Error('no clear button');
	return button;
}

describe('the clear button of the helm autocomplete, inside an input group addon', () => {
	it('is no stop of the Tab key, as in Base UI', async () => {
		expect((await clearButton(false)).getAttribute('tabindex')).toBe('-1');
	});

	it('is disabled from the first render with the autocomplete', async () => {
		expect((await clearButton(true)).disabled).toBe(true);
	});

	it('looks like the ghost icon button of an input group by itself, as in shadcn, and keeps a class of the app', async () => {
		const { classList } = await clearButton(false);
		for (const name of ['spartan-button-variant-ghost', 'spartan-input-group-button-size-icon-xs', 'own-class']) {
			expect(classList).toContain(name);
		}
	});
});
