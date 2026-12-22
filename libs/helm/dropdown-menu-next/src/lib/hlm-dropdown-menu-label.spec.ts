import { ChangeDetectionStrategy, Component, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { HlmDropdownMenuImports } from '../index';

@Component({
	imports: [HlmDropdownMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmDropdownMenu>
			<button hlmDropdownMenuTrigger data-testid="trigger">Open</button>
			<div hlmDropdownMenuContent *hlmDropdownMenuPortal>
				<div hlmDropdownMenuLabel>My account</div>
			</div>
		</div>
	`,
})
class LabelWithoutGroupHost {}

describe('HlmDropdownMenuLabel', () => {
	it('reports an error outside a group, and names the fix', async () => {
		const handleError = vi.fn<(error: unknown) => void>();
		TestBed.configureTestingModule({
			providers: [{ provide: ErrorHandler, useValue: { handleError } }],
			rethrowApplicationErrors: false,
		});
		const fixture = TestBed.createComponent(LabelWithoutGroupHost);
		fixture.detectChanges();
		document.querySelector<HTMLElement>('[data-testid="trigger"]')?.click();
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(handleError).toHaveBeenCalled();
		});
		fixture.destroy();
		expect(handleError).toHaveBeenCalledWith(
			expect.objectContaining({
				message:
					'BrnMenu: brnMenuGroupLabel must be placed inside an element with brnMenuGroup or brnMenuRadioGroup. ' +
					'The label names the group it is placed in. ' +
					'Fix: wrap it and its items in an element with `brnMenuGroup`.',
			}),
		);
	});
});
