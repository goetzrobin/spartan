import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnCompositeImports } from '@spartan-ng/brain/composite-next';
import { BrnMenuImports } from '@spartan-ng/brain/menu-next';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports } from '../index';

@Component({
	imports: [BrnDialogImports, BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot role="toolbar" orientation="horizontal" data-testid="toolbar">
			<button brnCompositeItem>First</button>
			<div brnDialog [modal]="false">
				<button brnCompositeItem brnDialogTrigger data-testid="open">Open</button>
				<div brnDialogPopup *brnDialogPortal="let context; container: inside() ? holder : undefined">
					<textarea data-testid="editor"></textarea>
				</div>
			</div>
			<button brnCompositeItem>Last</button>
			<div #holder></div>
		</div>
	`,
})
class ToolbarHost {
	public readonly inside = signal(false);
}

function need(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`No element with data-testid="${id}" is rendered.`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 2; pass += 1) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

@Component({
	imports: [BrnDialogImports, BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true" [modal]="false">
			<button brnMenuTrigger>Actions</button>
			<div brnMenuPopup *brnMenuPortal>
				<ng-container brnSubmenu [defaultOpen]="true">
					<div brnSubmenuTrigger data-testid="more">More</div>
					<div brnMenuPopup *brnMenuPortal>
						<button brnMenuItem>Item</button>
						<div brnDialog [open]="true" [modal]="false">
							<div brnDialogPopup *brnDialogPortal>
								<textarea aria-label="Editor" data-testid="editor"></textarea>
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

describe('BrnDialogPopup in a toolbar, from Base UI dialogPopupKeyTests.tsx:67-99', () => {
	it.each([
		{ name: 'outside', inside: false, expectedKeys: ['ArrowRight', 'a'] },
		{ name: 'inside', inside: true, expectedKeys: ['a'] },
	])('keeps focus in a popup portaled $name the toolbar', async ({ inside, expectedKeys }) => {
		const fixture = TestBed.createComponent(ToolbarHost);
		fixture.componentInstance.inside.set(inside);
		await settle(fixture);
		await userEvent.click(need('open'));
		await settle(fixture);
		const editor = need('editor');
		await userEvent.click(editor);
		expect(editor).toHaveFocus();
		expect(need('toolbar').contains(editor)).toBe(inside);

		await userEvent.keyboard('{ArrowRight}a');
		await settle(fixture);
		expect(editor).toHaveFocus();
		expect(received).toEqual(expectedKeys);
	});

	it('keeps the parent submenu open when ArrowLeft is pressed in the popup', async () => {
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
