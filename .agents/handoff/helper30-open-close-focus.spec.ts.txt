import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports } from '../index';
import { find, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover #outer="brnPopover">
			<div brnPopoverPopup *brnPopoverPortal data-testid="outer">
				Outer
				<div brnPopover #inner="brnPopover">
					<div brnPopoverPopup *brnPopoverPortal data-testid="inner">Inner</div>
				</div>
			</div>
		</div>
	`,
})
class Host {
	public readonly outer = viewChild.required<BrnPopover>('outer');
	public readonly inner = viewChild<BrnPopover>('inner');
}

describe.each(brnChangeDetectionModes)('a popover closed in the tick it opens (%s)', (_mode, providers) => {
	it('does not take the focus, so the popover around it stays open', async () => {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		fixture.componentInstance.outer().api.open();
		await until(fixture, () => find('outer') !== null && fixture.componentInstance.inner() !== undefined);
		await settle(fixture);
		const focused: (string | undefined)[] = [];
		const note = (event: FocusEvent) => focused.push((event.target as HTMLElement).dataset['testid']);
		document.addEventListener('focusin', note);
		fixture.componentInstance.inner()?.api.open();
		fixture.componentInstance.inner()?.api.close();
		await settle(fixture);
		document.removeEventListener('focusin', note);
		expect({ outer: fixture.componentInstance.outer().isOpen(), focused }).toEqual({ outer: true, focused: [] });
		fixture.destroy();
	});
});
