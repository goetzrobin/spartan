import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover keepMounted>
			<button brnPopoverTrigger id="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">Content</div>
		</div>
	`,
})
class KeptHost {}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

describe('BrnPopover keepMounted', () => {
	it('renders the popup hidden before it is first opened, as Base UI does', async () => {
		const fixture = TestBed.createComponent(KeptHost);
		try {
			await settle(fixture);
			const content = document.querySelector<HTMLElement>('[data-testid="content"]');
			expect(content).not.toBeNull();
			expect(content?.hasAttribute('data-open')).toBe(false);
			expect(content?.checkVisibility()).toBe(false);
		} finally {
			fixture.destroy();
		}
	});
});
