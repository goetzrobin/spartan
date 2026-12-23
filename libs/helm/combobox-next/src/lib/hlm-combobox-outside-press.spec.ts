import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { HlmComboboxImports } from '../index';

@Component({
	selector: 'hlm-combobox-outside-press-host',
	imports: [HlmComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmCombobox [defaultOpen]="true" [outsidePress]="outsidePress()" (openChange)="opens.push($event)">
			<input hlmComboboxInput aria-label="Character" />
			<div hlmComboboxContent *hlmComboboxPortal>
				<div hlmComboboxList><div hlmComboboxItem value="Doc Brown">Doc Brown</div></div>
			</div>
		</div>
		<p>Outside</p>
	`,
})
class OutsidePressHost {
	public readonly outsidePress = signal<'intentional' | undefined>(undefined);
	public readonly opens: boolean[] = [];
}

describe('the outside press of a helm combobox', () => {
	it.each([
		{ setting: undefined, atPress: [false] },
		{ setting: 'intentional', atPress: [] },
	] as const)(
		'reports $atPress at the press and has closed once after the click, with outsidePress $setting',
		async (row) => {
			const { fixture } = await render(OutsidePressHost);
			const host = fixture.componentInstance;
			host.outsidePress.set(row.setting);
			fixture.detectChanges();
			await screen.findByRole('listbox');
			await fixture.whenStable();
			const outside = screen.getByText('Outside');
			outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }));
			expect(host.opens).toEqual(row.atPress);
			outside.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse' }));
			outside.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
			expect(host.opens).toEqual([false]);
		},
	);
});
