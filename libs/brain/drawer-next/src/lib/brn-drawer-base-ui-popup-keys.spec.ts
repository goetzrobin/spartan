import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '@spartan-ng/brain/menu-next';
import { userEvent } from 'vitest/browser';
import { BrnDrawerImports } from '../index';
import { need, settle } from './brn-drawer-testing.test';

type Wrapper = 'standalone' | 'under a menu root with no open menu';

@Component({
	imports: [BrnDrawerImports, BrnMenuImports, NgTemplateOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-template #drawer>
			<div brnDrawer [open]="true">
				<div brnDrawerViewport *brnDrawerPortal style="position: fixed; inset: 0">
					<div brnDrawerPopup>
						<textarea aria-label="Editor" data-testid="editor"></textarea>
					</div>
				</div>
			</div>
		</ng-template>
		@if (wrapper() === 'standalone') {
			<ng-container [ngTemplateOutlet]="drawer" />
		} @else {
			<div brnMenu [modal]="false">
				<button brnMenuTrigger>Actions</button>
				<ng-container [ngTemplateOutlet]="drawer" />
			</div>
		}
	`,
})
class StandaloneHost {
	public readonly wrapper = signal<Wrapper>('standalone');
}

@Component({
	imports: [BrnDrawerImports, BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true" [modal]="false">
			<button brnMenuTrigger>Actions</button>
			<div brnMenuPopup *brnMenuPortal>
				<ng-container brnSubmenu [defaultOpen]="true">
					<div brnSubmenuTrigger data-testid="more">More</div>
					<div brnMenuPopup *brnMenuPortal>
						<button brnMenuItem>Item</button>
						<div brnDrawer [open]="true" [modal]="false">
							<div brnDrawerViewport *brnDrawerPortal>
								<div brnDrawerPopup>
									<textarea aria-label="Editor" data-testid="editor"></textarea>
								</div>
							</div>
						</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class SubmenuHost {}

const received: string[] = [];

function record(event: KeyboardEvent): void {
	received.push(event.key);
}

beforeEach(() => {
	received.splice(0);
	document.addEventListener('keydown', record);
});

afterEach(() => {
	document.removeEventListener('keydown', record);
});

describe('BrnDrawerPopup composite key propagation, from Base UI dialogPopupKeyTests.tsx', () => {
	it.each<Wrapper>(['standalone', 'under a menu root with no open menu'])(
		'lets document listeners receive navigation keys when %s [drw-287]',
		async (wrapper) => {
			const fixture = TestBed.createComponent(StandaloneHost);
			fixture.componentInstance.wrapper.set(wrapper);
			await settle(fixture);
			const editor = need('editor');

			await userEvent.click(editor);
			expect(editor).toHaveFocus();
			await userEvent.keyboard('{ArrowUp}{ArrowDown}{ArrowLeft}{ArrowRight}{Home}{End}');
			expect(received).toEqual(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End']);
		},
	);

	it('keeps the parent submenu open when ArrowLeft is pressed in the popup [drw-289]', async () => {
		const fixture = TestBed.createComponent(SubmenuHost);
		await settle(fixture);
		const more = need('more');
		const editor = need('editor');
		editor.focus();
		await settle(fixture);
		expect(editor).toHaveFocus();
		expect(more).toHaveAttribute('aria-expanded', 'true');

		await userEvent.keyboard('{ArrowLeft}');
		await settle(fixture);
		expect(more).toHaveAttribute('aria-expanded', 'true');
		expect(editor).toHaveFocus();
	});
});
