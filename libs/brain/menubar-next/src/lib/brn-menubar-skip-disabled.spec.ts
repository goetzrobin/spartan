import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenubarImports } from '../index';
import { focused, get, settle } from './brn-menubar-testing';

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenubar>
			<div brnMenubarMenu skipDisabled [modal]="false">
				<button brnMenubarTrigger data-testid="file">File</button>
				<div brnMenuContent *brnMenuPortal>
					<div brnMenuItem data-testid="new">New</div>
					<div brnMenuItem disabled data-testid="save">Save</div>
					<ng-container brnSubmenu>
						<div brnSubmenuTrigger data-testid="share">Share</div>
						<div brnMenuContent *brnMenuPortal>
							<div brnMenuItem data-testid="email">Email</div>
							<div brnMenuItem disabled data-testid="link">Copy link</div>
							<div brnMenuItem data-testid="print">Print</div>
						</div>
					</ng-container>
				</div>
			</div>
			<div brnMenubarMenu [modal]="false">
				<button brnMenubarTrigger data-testid="edit">Edit</button>
				<div brnMenuContent *brnMenuPortal>
					<div brnMenuItem data-testid="undo">Undo</div>
					<div brnMenuItem disabled data-testid="redo">Redo</div>
				</div>
			</div>
		</div>
	`,
})
class SkipDisabledBar {}

describe('BrnMenubarMenu skipDisabled', () => {
	it('skips disabled items in a menu that sets it, and in its submenus, but not in the others', async () => {
		const fixture = TestBed.createComponent(SkipDisabledBar);
		await settle(fixture);
		const press = async (keys: string): Promise<void> => {
			await userEvent.keyboard(keys);
			await settle(fixture);
		};
		get('file').focus();
		await press('{ArrowDown}');
		expect(focused()).toBe('new');
		await press('{ArrowDown}');
		expect(focused()).toBe('share');
		await press('{ArrowRight}');
		expect(focused()).toBe('email');
		await press('{ArrowDown}');
		expect(focused()).toBe('print');
		await press('{Escape}');
		await press('{Escape}');
		get('edit').focus();
		await press('{ArrowDown}');
		expect(focused()).toBe('undo');
		await press('{ArrowDown}');
		expect(focused()).toBe('redo');
		fixture.destroy();
	});
});
