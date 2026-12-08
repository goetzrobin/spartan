import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports, type BrnPopoverOwnerChange } from '../index';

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

describe('BrnPopover owner change', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('tells the behaviour which trigger the open popup moved from and to, before the view renders again', async () => {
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

		expect(seen.map((entry) => entry.change)).toEqual([
			{ from: null, to: 'one' },
			{ from: 'one', to: 'two' },
			{ from: 'two', to: null },
		]);
		expect(seen.map((entry) => entry.mounted)).toEqual([true, true, true]);
		fixture.destroy();
	});
});
