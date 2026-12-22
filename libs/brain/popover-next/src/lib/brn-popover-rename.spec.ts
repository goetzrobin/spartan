import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrnPopover, BrnPopoverImports } from '../index';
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
			<div brnPopoverPopup *brnPopoverPortal="let ctx; handle: editor" data-testid="popup">Row {{ ctx.payload }}</div>
		</div>
	`,
})
class RecycledRows {
	public readonly editor = createBrnPopoverHandle<string>();
	public readonly offset = signal(0);
	public readonly mode = signal<'follow' | 'close'>('follow');
	public readonly renamed = signal<string | null>(null);
	public readonly visible = computed(() => {
		const visible = rows.slice(this.offset(), this.offset() + 3);
		const renamed = this.renamed();
		return renamed === null ? visible : [renamed, ...visible.slice(1)];
	});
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

	it('follow: when the open row scrolls out of the reused buttons, the popup hides and comes back with it', async () => {
		const fixture = await openFirstRow('follow');
		fixture.componentInstance.offset.set(1);
		await settle(fixture);
		expect(slot(0)?.id).toBe('edit-b');
		expect(slot(0)?.getAttribute('aria-expanded')).toBe('false');
		expect(popup()?.parentElement?.hasAttribute('data-anchor-hidden')).toBe(true);
		fixture.componentInstance.offset.set(0);
		await settle(fixture);
		expect(popup()?.parentElement?.hasAttribute('data-anchor-hidden')).toBe(false);
		expect(popup()?.textContent?.trim()).toBe('Row a');
	});

	it('follow: a lone rename keeps the popup on its button with the new id', async () => {
		const fixture = await openFirstRow('follow');
		const button = slot(0);
		fixture.componentInstance.renamed.set('a2');
		await settle(fixture);
		expect(button?.id).toBe('edit-a2');
		expect(button?.getAttribute('aria-expanded')).toBe('true');
		expect(fixture.componentInstance.editor.triggerId()).toBe('edit-a2');
		popup()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await settle(fixture);
		expect(document.activeElement).toBe(button);
	});

	it('hears of no other payload for the open row when the list scrolls down', async () => {
		const fixture = TestBed.createComponent(RecycledRows);
		await settle(fixture);
		await press(fixture, slot(1));
		expect(popup()?.textContent?.trim()).toBe('Row b');
		const send = vi.spyOn(fixture.debugElement.query(By.directive(BrnPopover)).injector.get(BrnPopover), 'send');
		fixture.componentInstance.offset.set(1);
		await settle(fixture);

		const heard = send.mock.calls.map(([event]) => event);
		expect(heard.some((event) => event.type === 'trigger-mounted')).toBe(true);
		expect(heard).not.toContainEqual({ type: 'payload-changed', trigger: 'edit-b' });
	});

	it('known limit: when the list scrolls back up, the open row hears of the payload of another row', async () => {
		const fixture = TestBed.createComponent(RecycledRows);
		fixture.componentInstance.offset.set(1);
		await settle(fixture);
		await press(fixture, slot(0));
		expect(popup()?.textContent?.trim()).toBe('Row b');
		const send = vi.spyOn(fixture.debugElement.query(By.directive(BrnPopover)).injector.get(BrnPopover), 'send');
		fixture.componentInstance.offset.set(0);
		await settle(fixture);

		expect(send.mock.calls.map(([event]) => event)).toContainEqual({ type: 'payload-changed', trigger: 'edit-b' });
		expect(popup()?.textContent?.trim()).toBe('Row b');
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
		'%s: the open row moving to another reused button keeps its row, or closes',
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
				expect(slot(0)?.getAttribute('aria-expanded')).toBe('true');
				expect(slot(1)?.getAttribute('aria-expanded')).toBe('false');
				expect(popup()?.textContent?.trim()).toBe('Row b');
			}
		},
	);

	describe('showing a hidden popup again', () => {
		let style: HTMLStyleElement;
		beforeEach(() => {
			style = document.createElement('style');
			style.textContent = `
				@keyframes brn-test-enter { from { opacity: 0.5; } to { opacity: 1; } }
				[data-testid='popup'] { animation: brn-test-enter 10s !important; transition: all 10s !important; }
				[data-anchor-hidden]:has(> [data-testid='popup']) { visibility: hidden; transition: none !important; }
			`;
			document.head.append(style);
		});
		afterEach(() => {
			style.remove();
		});

		const enterTime = () => {
			const enter = popup()
				?.getAnimations()
				.find((animation) => animation instanceof CSSAnimation);
			expect(enter).toBeDefined();
			return Number(enter?.currentTime);
		};
		const sliding = () =>
			popup()
				?.getAnimations()
				.some((a) => a instanceof CSSTransition && ['top', 'left'].includes(a.transitionProperty)) ?? true;

		it('at another trigger, it appears there without sliding and plays its enter animation again', async () => {
			const fixture = await openFirstRow('follow');
			await new Promise((resolve) => setTimeout(resolve, 300));
			fixture.componentInstance.offset.set(1);
			await settle(fixture);
			expect(popup()?.parentElement?.hasAttribute('data-anchor-hidden')).toBe(true);
			await press(fixture, slot(2));
			expect(popup()?.parentElement?.hasAttribute('data-anchor-hidden')).toBe(false);
			expect(popup()?.textContent?.trim()).toBe('Row d');
			expect(sliding()).toBe(false);
			expect(enterTime()).toBeLessThan(250);
		});

		it('at its own row scrolled back, it appears without replaying the enter animation', async () => {
			const fixture = await openFirstRow('follow');
			await new Promise((resolve) => setTimeout(resolve, 300));
			fixture.componentInstance.offset.set(1);
			await settle(fixture);
			fixture.componentInstance.offset.set(0);
			await settle(fixture);
			expect(popup()?.parentElement?.hasAttribute('data-anchor-hidden')).toBe(false);
			expect(sliding()).toBe(false);
			expect(enterTime()).toBeGreaterThan(250);
		});
	});
});
