import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmAutocompleteImports } from '../index';

@Component({
	imports: [HlmAutocompleteImports, HlmInputGroupImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmAutocomplete>
			<div hlmAutocompleteInputGroup>
				<input hlmAutocompleteInput aria-label="Fruit" />
				<hlm-input-group-addon align="inline-end">
					<button hlmAutocompleteTrigger aria-label="Open" class="own-class" data-testid="grouped">▾</button>
				</hlm-input-group-addon>
			</div>
		</div>
		<div hlmAutocomplete>
			<button hlmAutocompleteTrigger class="own-class" data-testid="alone">Open</button>
			<div hlmAutocompleteContent *hlmAutocompletePortal>
				<input hlmAutocompleteInput aria-label="Fruit" />
			</div>
		</div>
	`,
})
class TriggerHost {}

const GROUP_BUTTON = [
	'spartan-button-variant-ghost',
	'spartan-input-group-button',
	'spartan-input-group-button-size-icon-xs',
];

async function trigger(id: 'grouped' | 'alone'): Promise<HTMLButtonElement> {
	const fixture = TestBed.createComponent(TriggerHost);
	await fixture.whenStable();
	const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(`[data-testid="${id}"]`);
	if (button === null) throw new Error(`no trigger "${id}"`);
	return button;
}

describe('the trigger of the helm autocomplete', () => {
	it('looks like the ghost icon button of an input group inside one, as in shadcn, and keeps a class of the app', async () => {
		const { classList } = await trigger('grouped');
		for (const name of [...GROUP_BUTTON, 'spartan-combobox-trigger', 'own-class']) {
			expect(classList).toContain(name);
		}
	});

	it('gives its place to a clear button that shows, and has no background of its own while the popup is open', async () => {
		const { classList } = await trigger('grouped');
		expect(classList).toContain('group-has-[[data-slot=autocomplete-clear]:not([hidden])]/input-group:hidden');
		expect(classList).toContain('data-popup-open:bg-transparent');
	});

	it('has the trigger class of shadcn alone outside an input group, where the app gives it its look', async () => {
		const { classList } = await trigger('alone');
		expect(classList).toContain('spartan-combobox-trigger');
		expect(classList).toContain('own-class');
		for (const name of GROUP_BUTTON) expect(classList).not.toContain(name);
	});
});
