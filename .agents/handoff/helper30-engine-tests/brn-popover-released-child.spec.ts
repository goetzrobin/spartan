import { ChangeDetectionStrategy, Component, Directive, signal, viewChildren } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports, provideBrnPopoverParent } from '../index';
import { find, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Directive({ selector: '[brnTestChildPopover]', providers: [provideBrnPopoverParent()] })
class ChildPopover {}

@Component({
	imports: [BrnPopoverImports, ChildPopover],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [open]="open()" [suspended]="suspended()">
			<div brnPopoverPopup *brnPopoverPortal data-testid="parent">
				<div brnPopover brnTestChildPopover (openChange)="childChanges.push($event)">
					<div brnPopoverPopup *brnPopoverPortal data-testid="child">Child</div>
				</div>
			</div>
		</div>
	`,
})
class ReleasedChildHost {
	public readonly open = signal(true);
	public readonly suspended = signal(false);
	public readonly popovers = viewChildren(BrnPopover);
	public readonly childChanges: boolean[] = [];
}

describe.each(brnChangeDetectionModes)('BrnPopover child released during a render (%s)', (_mode, providers) => {
	it.each(['open input', 'suspension'] as const)('reports its close after the render: %s', async (closedBy) => {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(ReleasedChildHost);
		const host = fixture.componentInstance;
		await until(fixture, () => find('parent') !== null);
		host.popovers()[1]?.api.open();
		await until(fixture, () => find('child') !== null);
		host.childChanges.length = 0;
		if (closedBy === 'suspension') host.suspended.set(true);
		else host.open.set(false);
		fixture.detectChanges();
		expect(host.childChanges).toEqual([]);
		await settle(fixture);
		expect(host.childChanges).toEqual([false]);
	});
});
