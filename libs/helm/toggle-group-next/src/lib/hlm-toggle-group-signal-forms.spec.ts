import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { disabled, form, FormField, minLength } from '@angular/forms/signals';
import { fireEvent, render } from '@testing-library/angular';
import { HlmToggleGroup } from './hlm-toggle-group';
import { HlmToggleGroupItem } from './hlm-toggle-group-item';

const START: { selection: string[] } = { selection: [] };

@Component({
	imports: [HlmToggleGroup, HlmToggleGroupItem, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-toggle-group [formField]="f.selection">
			<button hlmToggleGroupItem data-testid="item-1" value="option-1">1</button>
			<button hlmToggleGroupItem data-testid="item-2" value="option-2">2</button>
		</hlm-toggle-group>
	`,
})
class Host {
	public readonly isDisabled = signal(false);
	public readonly model = signal({ selection: START.selection });
	public readonly f = form(this.model, (path) => {
		disabled(path.selection, () => this.isDisabled());
		minLength(path.selection, 1);
	});
}

function renderHost(selection: string[] = []) {
	START.selection = selection;
	return render(Host);
}

describe('HlmToggleGroup in signal forms', () => {
	it('reflects the initial field value [ngtgg-53]', async () => {
		const { getByTestId, fixture } = await renderHost(['option-1']);
		expect(getByTestId('item-1')).toHaveAttribute('data-pressed');
		expect(getByTestId('item-2')).not.toHaveAttribute('data-pressed');
		expect(fixture.componentInstance.f.selection().value()).toEqual(['option-1']);
	});

	it('updates the model on click and the DOM on a model change [ngtgg-54]', async () => {
		const { getByTestId, fixture } = await renderHost();
		const item1 = getByTestId('item-1');

		fireEvent.click(item1);
		await fixture.whenStable();
		expect(fixture.componentInstance.model().selection).toEqual(['option-1']);
		expect(item1).toHaveAttribute('data-pressed');

		fixture.componentInstance.model.set({ selection: [] });
		await fixture.whenStable();
		expect(item1).not.toHaveAttribute('data-pressed');
	});

	it('reflects the disabled state from the field [ngtgg-55]', async () => {
		const { getByRole, fixture } = await renderHost();
		expect(getByRole('group')).not.toHaveAttribute('data-disabled');

		fixture.componentInstance.isDisabled.set(true);
		await fixture.whenStable();
		expect(getByRole('group')).toHaveAttribute('data-disabled');
	});

	it('does not select while the field is disabled [ngtgg-56]', async () => {
		const { getByTestId, fixture } = await renderHost();
		fixture.componentInstance.isDisabled.set(true);
		await fixture.whenStable();

		fireEvent.click(getByTestId('item-1'));
		await fixture.whenStable();
		expect(fixture.componentInstance.model().selection).toEqual([]);
		expect(getByTestId('item-1')).not.toHaveAttribute('data-pressed');
	});

	it('marks the field as touched on focusout [ngtgg-57]', async () => {
		const { getByTestId, getByRole, fixture } = await renderHost();
		expect(fixture.componentInstance.f.selection().touched()).toBe(false);

		getByTestId('item-1').focus();
		fireEvent.focusOut(getByRole('group'));
		await fixture.whenStable();
		expect(fixture.componentInstance.f.selection().touched()).toBe(true);
	});

	it('reports validation errors from the field [ngtgg-58]', async () => {
		const { getByTestId, fixture } = await renderHost();
		const field = fixture.componentInstance.f.selection;
		expect(field().invalid()).toBe(true);
		expect(field().errors()[0]?.kind).toBe('minLength');

		fireEvent.click(getByTestId('item-1'));
		await fixture.whenStable();
		expect(field().valid()).toBe(true);
	});
});
