import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCompositeImports } from '@spartan-ng/brain/composite-next';
import { userEvent } from 'vitest/browser';
import { BrnDrawerImports } from '../index';
import { need, settle } from './brn-drawer-testing.test';

@Component({
	imports: [BrnDrawerImports, BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot role="toolbar" orientation="horizontal" data-testid="toolbar">
			<button brnCompositeItem>First</button>
			<div brnDrawer [modal]="false">
				<button brnCompositeItem brnDrawerTrigger data-testid="open">Open</button>
				<div brnDrawerViewport *brnDrawerPortal="let context; container: inside() ? holder : undefined">
					<div brnDrawerPopup><textarea data-testid="editor"></textarea></div>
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

describe('BrnDrawerPopup in a toolbar, from Base UI dialogPopupKeyTests.tsx:67-99', () => {
	it.each([
		{ name: 'outside', inside: false, expectedKeys: ['ArrowRight', 'a'] },
		{ name: 'inside', inside: true, expectedKeys: ['a'] },
	])('keeps focus in a popup portaled $name the toolbar [drw-288]', async ({ inside, expectedKeys }) => {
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
});
