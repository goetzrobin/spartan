import { ChangeDetectionStrategy, Component, type OnInit, input } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { type BrnPopoverHandle, createBrnPopoverHandle } from './brn-popover-handle';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	selector: 'brn-open-on-init',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '',
})
class OpenOnInit implements OnInit {
	public readonly handle = input.required<BrnPopoverHandle>();

	ngOnInit(): void {
		this.handle().open('trigger');
	}
}

@Component({
	imports: [BrnPopoverImports, OpenOnInit],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [handle]="handle">
			<button brnPopoverTrigger id="trigger">Trigger</button>
			<brn-open-on-init [handle]="handle" />
			<div brnPopoverContent *brnPopoverPortal data-testid="content">Content</div>
		</div>
	`,
})
class OpenOnInitHost {
	public readonly handle = createBrnPopoverHandle();
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(brnChangeDetectionModes)(
	'BrnPopover opened by a child during its first render (%s)',
	(_mode, providers) => {
		beforeEach(() => {
			TestBed.configureTestingModule({ providers });
		});

		it('opens by trigger from a descendant ngOnInit on the first render, without a warning [detached-1]', async () => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
			try {
				const fixture = TestBed.createComponent(OpenOnInitHost);
				await settle(fixture);
				expect(warn).not.toHaveBeenCalled();
				expect(fixture.componentInstance.handle.isOpen()).toBe(true);
				expect(document.getElementById('trigger')?.getAttribute('aria-expanded')).toBe('true');
				expect(document.querySelector('[data-testid="content"]')).not.toBeNull();
				fixture.destroy();
			} finally {
				warn.mockRestore();
			}
		});
	},
);
