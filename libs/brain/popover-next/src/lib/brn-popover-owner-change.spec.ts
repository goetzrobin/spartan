import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports, type BrnPopoverOwnerChange } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger id="one">One</button>
			<button brnPopoverTrigger id="two">Two</button>
			<div brnPopoverContent *brnPopoverPortal="let ctx" data-testid="content">
				<span data-testid="text">Content</span>
			</div>
		</div>
	`,
})
class Host {
	public readonly popover = viewChild.required(BrnPopover);
}

function press(id: string): void {
	const element = document.getElementById(id) as HTMLElement;
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
}

describe.each(brnChangeDetectionModes)('BrnPopover owner change (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('tells the behaviour where the open popup moved, then that it closes and has closed', async () => {
		const fixture = TestBed.createComponent(Host);
		await fixture.whenStable();
		const seen: { change: BrnPopoverOwnerChange; mounted: boolean }[] = [];
		fixture.componentInstance.popover().behavior.use({
			ownerChanged: (change) => {
				seen.push({ change, mounted: document.querySelector('[data-testid="text"]') !== null });
			},
		});

		press('one');
		await fixture.whenStable();
		press('two');
		await fixture.whenStable();
		press('two');
		await fixture.whenStable();

		await vi.waitFor(() => {
			expect(seen.map((entry) => entry.change)).toEqual([
				{ kind: 'moved', from: null, to: 'one' },
				{ kind: 'moved', from: 'one', to: 'two' },
				{ kind: 'closing' },
				{ kind: 'closed' },
			]);
		});
		expect(seen.map((entry) => entry.mounted)).toEqual([true, true, true, false]);
		fixture.destroy();
	});
});
