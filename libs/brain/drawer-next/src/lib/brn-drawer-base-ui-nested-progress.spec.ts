import { ChangeDetectionStrategy, Component, type OnChanges, input, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawer, BrnDrawerImports } from '../index';
import { need, settle } from './brn-drawer-testing.test';

const notified: number[] = [];

@Component({
	selector: 'brn-nested-progress-probe',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '{{ progress() }}',
})
class NestedProgressProbe implements OnChanges {
	public readonly progress = input.required<number>();

	ngOnChanges(): void {
		notified.push(this.progress());
	}
}

@Component({
	imports: [BrnDrawerImports, NestedProgressProbe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer #parent="brnDrawer" [open]="true" [modal]="false">
			<brn-nested-progress-probe data-testid="nested-swipe-progress" [progress]="parent.nestedSwipeProgress()" />
			<div brnDrawer #child="brnDrawer" [open]="childOpen()" [modal]="false"></div>
		</div>
	`,
})
class NestedProgressHost {
	public readonly childOpen = signal(false);
	public readonly child = viewChild.required('child', { read: BrnDrawer });
}

describe('BrnDrawer nested swipe progress, from Base UI DrawerRoot.test.tsx', () => {
	it('normalizes invalid nested swipe progress without notifying for duplicate values [drw-13]', async () => {
		const fixture = TestBed.createComponent(NestedProgressHost);
		fixture.detectChanges();
		const reported = signal(0);
		Object.defineProperty(fixture.componentInstance.child(), 'relayedSwipeProgress', { value: reported });
		fixture.componentInstance.childOpen.set(true);
		await settle(fixture);
		const shown = need('nested-swipe-progress');
		notified.length = 0;

		reported.set(0.5);
		await settle(fixture);
		expect(shown).toHaveTextContent('0.5');
		expect(notified).toEqual([0.5]);

		reported.set(0.5);
		await settle(fixture);
		expect(shown).toHaveTextContent('0.5');
		expect(notified).toEqual([0.5]);

		reported.set(Number.NaN);
		await settle(fixture);
		expect(shown.textContent).toBe('0');
		expect(notified).toEqual([0.5, 0]);
	});
});
