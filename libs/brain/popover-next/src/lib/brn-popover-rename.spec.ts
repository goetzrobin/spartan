import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { createBrnPopoverHandle } from './brn-popover-handle';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

const rows = ['a', 'b', 'c', 'd', 'e'];

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@for (row of visible(); track $index) {
			<button brnPopoverTrigger [handle]="editor" [payload]="row" [id]="'edit-' + row" [attr.data-slot]="$index">
				{{ row }}
			</button>
		}
		<div brnPopover [handle]="editor" [triggerRenamed]="mode()">
			<div brnPopoverContent *brnPopoverPortal="let ctx; handle: editor" data-testid="popup">Row {{ ctx.payload }}</div>
		</div>
	`,
})
class RecycledRows {
	public readonly editor = createBrnPopoverHandle<string>();
	public readonly offset = signal(0);
	public readonly mode = signal<'follow' | 'close'>('follow');
	public readonly visible = computed(() => rows.slice(this.offset(), this.offset() + 3));
}

const slot = (index: number) => document.querySelector<HTMLElement>(`[data-slot="${index}"]`);
const popup = () => document.querySelector<HTMLElement>('[data-testid="popup"]');

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, element: HTMLElement | null): Promise<void> {
	element?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover trigger reused for another row (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function openFirstRow(mode: 'follow' | 'close'): Promise<ComponentFixture<RecycledRows>> {
		const fixture = TestBed.createComponent(RecycledRows);
		fixture.componentInstance.mode.set(mode);
		await settle(fixture);
		await press(fixture, slot(0));
		expect(popup()?.textContent?.trim()).toBe('Row a');
		return fixture;
	}

	it('follow: the popup stays open on the reused button and shows its new row', async () => {
		const fixture = await openFirstRow('follow');
		const button = slot(0);
		fixture.componentInstance.offset.set(1);
		await settle(fixture);
		expect(button?.id).toBe('edit-b');
		expect(button?.getAttribute('aria-expanded')).toBe('true');
		expect(fixture.componentInstance.editor.triggerId()).toBe('edit-b');
		expect(popup()?.textContent?.trim()).toBe('Row b');
		popup()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await settle(fixture);
		expect(document.activeElement).toBe(button);
	});

	it('close: reusing the button for another row closes the popup', async () => {
		const fixture = await openFirstRow('close');
		fixture.componentInstance.offset.set(1);
		await settle(fixture);
		expect(popup()).toBeNull();
		expect(slot(0)?.getAttribute('aria-expanded')).toBe('false');
	});

	it('after scrolling, handle.open() finds the new ids and not the old ones', async () => {
		const fixture = TestBed.createComponent(RecycledRows);
		await settle(fixture);
		fixture.componentInstance.offset.set(2);
		await settle(fixture);
		const { editor } = fixture.componentInstance;
		expect(() => editor.open('edit-a')).toThrow('no trigger uses the id "edit-a"');
		editor.open('edit-e');
		await settle(fixture);
		expect(popup()?.textContent?.trim()).toBe('Row e');
		expect(slot(2)?.getAttribute('aria-expanded')).toBe('true');
	});

	it.each(['follow', 'close'] as const)(
		'%s: the open row moving to another button is handled the same whichever button updates first',
		async (mode) => {
			const fixture = TestBed.createComponent(RecycledRows);
			fixture.componentInstance.mode.set(mode);
			await settle(fixture);
			await press(fixture, slot(1));
			expect(popup()?.textContent?.trim()).toBe('Row b');
			fixture.componentInstance.offset.set(1);
			await settle(fixture);
			if (mode === 'close') {
				expect(popup()).toBeNull();
			} else {
				expect(slot(1)?.getAttribute('aria-expanded')).toBe('true');
				expect(slot(0)?.getAttribute('aria-expanded')).toBe('false');
				expect(popup()?.textContent?.trim()).toBe('Row c');
			}
		},
	);
});
