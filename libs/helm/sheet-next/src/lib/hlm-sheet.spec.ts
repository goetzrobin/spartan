import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnSide } from '@spartan-ng/brain/popover-next';
import { itemAt } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { HlmSheetImports } from '../index';

const EXIT_MS = 150;

@Component({
	imports: [HlmSheetImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmSheet (openChange)="opens.push($event)">
			<button hlmSheetTrigger data-testid="trigger">Open Sheet</button>
			<hlm-sheet-content
				*hlmSheetPortal
				data-testid="content"
				[side]="side()"
				[closeLabel]="closeLabel()"
				[showCloseButton]="closeButton()"
				style="position: fixed; top: 0; right: 0"
			>
				<hlm-sheet-header>
					<h3 hlmSheetTitle>Edit Profile</h3>
					<p hlmSheetDescription>Change your name.</p>
				</hlm-sheet-header>
				<hlm-sheet-footer>
					<button hlmSheetClose data-testid="close">Cancel</button>
				</hlm-sheet-footer>
			</hlm-sheet-content>
		</ng-container>
	`,
})
class SheetHost {
	public readonly side = signal<BrnSide>('right');
	public readonly closeLabel = signal('Close');
	public readonly closeButton = signal(true);
	public readonly opens: boolean[] = [];
}

@Component({
	imports: [HlmSheetImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-sheet>
			<button hlmSheetTrigger data-testid="outer-trigger">Open Sheet</button>
			<hlm-sheet-content *hlmSheetPortal side="top" data-testid="outer" style="position: fixed; top: 0; left: 0">
				<ng-container hlmSheet>
					<button hlmSheetTrigger data-testid="nested-trigger">Open Nested</button>
					<hlm-sheet-content
						*hlmSheetPortal
						side="right"
						data-testid="nested"
						class="exits"
						style="position: fixed; top: 0; right: 0"
					>
						<button hlmSheetClose data-testid="nested-close">Close</button>
					</hlm-sheet-content>
				</ng-container>
			</hlm-sheet-content>
		</hlm-sheet>
	`,
})
class NestedSheetHost {}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const backdrops = () => Array.from(document.querySelectorAll<HTMLElement>('[data-brn-popover-backdrop]'));

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	await userEvent.click(get(id));
	await settle(fixture);
}

describe('HlmSheet', () => {
	let fixture: ComponentFixture<SheetHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SheetHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('opens with content and closes via the close button [old-sheet-1, sheet-8, sheet-9, sheet-14, sheet-15, sheet-21]', async () => {
		expect(get('trigger').getAttribute('data-slot')).toBe('sheet-trigger');
		await press(fixture, 'trigger');

		const content = get('content');
		expect(content.textContent).toContain('Edit Profile');
		expect(content.getAttribute('data-slot')).toBe('sheet-content');
		expect(content.getAttribute('role')).toBe('dialog');
		expect(content.getAttribute('aria-modal')).toBe('true');
		expect(content.className).toContain('spartan-sheet-content');
		const slots = Array.from(content.querySelectorAll('[data-slot]')).map((part) => part.getAttribute('data-slot'));
		expect(slots).toEqual([
			'sheet-header',
			'sheet-title',
			'sheet-description',
			'sheet-footer',
			'sheet-close',
			'sheet-close',
		]);
		expect(content.querySelector('[data-slot="sheet-header"]')?.className).toContain('spartan-sheet-header');
		expect(content.querySelector('[data-slot="sheet-footer"]')?.className).toContain('spartan-sheet-footer');
		const title = content.querySelector('[data-slot="sheet-title"]');
		const description = content.querySelector('[data-slot="sheet-description"]');
		expect(title?.className).toContain('spartan-sheet-title');
		expect(description?.className).toContain('spartan-sheet-description');
		expect(content.getAttribute('aria-labelledby')).toBe(title?.id);
		expect(content.getAttribute('aria-describedby')).toBe(description?.id);
		expect(backdrops()).toHaveLength(1);
		expect(itemAt(backdrops(), 0, 'backdrops()').className).toContain('spartan-sheet-overlay');
		expect(content.querySelector('.spartan-sheet-close .sr-only')?.textContent?.trim()).toBe('Close');

		await press(fixture, 'close');
		expect(find('content')).toBeNull();
		expect(backdrops()).toHaveLength(0);
		expect(fixture.componentInstance.opens).toEqual([true, false]);
		expect(document.activeElement).toBe(get('trigger'));
	});

	it('uses the close label input for the close button, and closes from it [old-sheet-2, sheet-7]', async () => {
		fixture.componentInstance.closeLabel.set('Schließen');
		await press(fixture, 'trigger');

		const close = get('content').querySelector<HTMLElement>('.spartan-sheet-close');
		expect(close?.getAttribute('data-slot')).toBe('sheet-close');
		expect(close?.querySelector('.sr-only')?.textContent?.trim()).toBe('Schließen');
		expect(close?.querySelector('ng-icon')).not.toBeNull();
		close?.click();
		await settle(fixture);
		expect(find('content')).toBeNull();
	});

	it('leaves the close button out with showCloseButton false [sheet-7]', async () => {
		fixture.componentInstance.closeButton.set(false);
		await press(fixture, 'trigger');
		expect(get('content').querySelector('.spartan-sheet-close')).toBeNull();
		expect(get('content').querySelectorAll('[data-slot="sheet-close"]')).toHaveLength(1);
	});

	it('opens on the right unless told, and carries the slide classes of every side [sheet-1, sheet-2, sheet-5]', async () => {
		await press(fixture, 'trigger');
		const content = get('content');
		expect(content.getAttribute('data-side')).toBe('right');
		const names = content.className.split(/\s+/);
		for (const side of ['top', 'right', 'bottom', 'left'] as const) {
			fixture.componentInstance.side.set(side);
			await settle(fixture);
			expect(content.getAttribute('data-side')).toBe(side);
			const slides = names.filter((name) => name.startsWith(`data-[side=${side}]:`));
			expect(slides.some((name) => name.includes('data-starting-style:translate-'))).toBe(true);
			expect(slides.some((name) => name.includes('data-ending-style:translate-'))).toBe(true);
		}
	});
});

describe('HlmSheet nested', () => {
	let style: HTMLStyleElement;

	beforeEach(() => {
		style = document.createElement('style');
		style.textContent = `
			.exits { transition: opacity ${EXIT_MS}ms linear !important; }
			.exits[data-ending-style] { opacity: 0; }
		`;
		document.head.append(style);
	});

	afterEach(() => {
		style.remove();
	});

	it('uses the nested sheet side instead of the parent sheet side [old-sheet-3, sheet-4, sheet-19]', async () => {
		const fixture = TestBed.createComponent(NestedSheetHost);
		await settle(fixture);
		await press(fixture, 'outer-trigger');
		await press(fixture, 'nested-trigger');
		expect(get('nested').getAttribute('data-side')).toBe('right');
		expect(get('outer').getAttribute('data-side')).toBe('top');
		expect(backdrops().map((backdrop) => backdrop.className.includes('spartan-sheet-overlay'))).toEqual([true, false]);

		await press(fixture, 'nested-close');
		const closing = get('nested');
		expect(closing.hasAttribute('data-closed')).toBe(true);
		expect(closing.hasAttribute('data-ending-style')).toBe(true);
		expect(closing.getAttribute('data-side')).toBe('right');
		expect(get('outer').hasAttribute('data-open')).toBe(true);

		await wait(EXIT_MS * 2);
		await settle(fixture);
		expect(find('nested')).toBeNull();
		expect(get('outer').getAttribute('data-side')).toBe('top');
		expect(get('outer').hasAttribute('data-open')).toBe(true);
		fixture.destroy();
	});
});
