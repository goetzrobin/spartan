import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	ElementRef,
	afterNextRender,
	inject,
	signal,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle } from './brn-menu-testing';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span id="commands-label">Commands</span>
		<div brnMenu [open]="true" [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuContent *brnMenuPortal aria-label="Commands" data-testid="labelled">
				<div brnMenuItem>Item</div>
			</div>
		</div>
		<div brnMenu [open]="true" [modal]="false">
			<button brnMenuTrigger>Other</button>
			<section brnMenuContent *brnMenuPortal aria-labelledby="commands-label" data-testid="labelled-by">
				<div brnMenuItem>Item</div>
			</section>
		</div>
	`,
})
class LabelHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<button type="button" data-testid="custom">Custom</button>
				<a href="#profile" data-testid="profile">Profile</a>
				<div brnMenuItem data-testid="one">One</div>
				<div brnMenuItem data-testid="two">Two</div>
				<div brnMenuItem data-testid="three">Three</div>
			</div>
		</div>
	`,
})
class CustomContentHost {}

@Directive({ selector: '[brnTestAutofocus]' })
class TestAutofocus {
	constructor() {
		const element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		afterNextRender(() => {
			element.focus();
		});
	}
}

@Component({
	imports: [BrnMenuImports, TestAutofocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="other">Other</button>
			<div brnMenuContent *brnMenuPortal>
				<div brnMenuItem data-testid="other-item">Item</div>
			</div>
		</div>
		@if (renaming()) {
			<input aria-label="Name" data-testid="name" brnTestAutofocus />
		}
		<div brnMenu (openChangeComplete)="completed($event)">
			<button brnMenuTrigger data-testid="actions" [hidden]="renaming()">Actions</button>
			<div brnMenuContent *brnMenuPortal>
				<div brnMenuItem data-testid="rename" (click)="renameRequested.set(true)">Rename</div>
			</div>
		</div>
	`,
})
class RenameHost {
	public readonly renaming = signal(false);
	public readonly renameRequested = signal(false);

	public completed(open: boolean): void {
		if (open || !this.renameRequested()) return;
		this.renameRequested.set(false);
		this.renaming.set(true);
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuContent *brnMenuPortal data-testid="popup">
				<div brnMenuItem>Item</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="submenu-trigger">More</div>
					<div brnMenuContent *brnMenuPortal data-testid="submenu-popup">
						<div brnMenuItem>Sub item</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class NestedHost {}

async function until(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	await vi.waitFor(
		async () => {
			fixture.detectChanges();
			await fixture.whenStable();
			check();
		},
		{ timeout: 3000, interval: 10 },
	);
}

describe('BrnMenu popup', () => {
	it('uses an aria-label instead of the trigger label [menu-431]', async () => {
		const fixture = TestBed.createComponent(LabelHost);
		await settle(fixture);
		const popup = get('labelled');
		expect(popup.getAttribute('role')).toBe('menu');
		expect(popup.getAttribute('aria-label')).toBe('Commands');
		expect(popup.hasAttribute('aria-labelledby')).toBe(false);
		fixture.destroy();
	});

	it('uses aria-labelledby from a render element [menu-432]', async () => {
		const fixture = TestBed.createComponent(LabelHost);
		await settle(fixture);
		const popup = get('labelled-by');
		expect(popup.localName).toBe('section');
		expect(popup.getAttribute('aria-labelledby')).toBe('commands-label');
		expect(document.getElementById('commands-label')?.textContent).toBe('Commands');
		fixture.destroy();
	});

	describe('custom popup content', () => {
		let fixture: ComponentFixture<CustomContentHost>;

		beforeEach(async () => {
			fixture = TestBed.createComponent(CustomContentHost);
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it('enters the items at the list boundary when an arrow key leaves custom popup content [menu-434]', async () => {
			await userEvent.click(get('trigger'));
			await settle(fixture);
			get('one').focus();
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => {
				expect(focused()).toBe('two');
			});

			get('custom').focus();
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => {
				expect(focused()).toBe('one');
			});
		});

		it('moves focus into the items when the boundary item is already highlighted [menu-435]', async () => {
			get('trigger').focus();
			await userEvent.keyboard('{Enter}');
			await until(fixture, () => {
				expect(get('one').hasAttribute('data-highlighted')).toBe(true);
			});
			get('profile').focus();
			expect(get('one').hasAttribute('data-highlighted')).toBe(true);

			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => {
				expect(focused()).toBe('one');
			});
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => {
				expect(focused()).toBe('two');
			});
		});

		it('moves focus into the items when the last item is already highlighted [menu-436]', async () => {
			get('trigger').focus();
			await userEvent.keyboard('{ArrowUp}');
			await until(fixture, () => {
				expect(get('three').hasAttribute('data-highlighted')).toBe(true);
			});
			get('profile').focus();
			expect(get('three').hasAttribute('data-highlighted')).toBe(true);

			await userEvent.keyboard('{ArrowUp}');
			await until(fixture, () => {
				expect(focused()).toBe('three');
			});
			await userEvent.keyboard('{ArrowUp}');
			await until(fixture, () => {
				expect(focused()).toBe('two');
			});
		});
	});

	it('keeps focus on an input that autofocuses when the trigger is hidden as the menu closes [menu-438]', async () => {
		const fixture = TestBed.createComponent(RenameHost);
		await settle(fixture);

		await userEvent.click(get('other'));
		await until(fixture, () => {
			expect(find('other-item')).not.toBeNull();
		});
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(find('other-item')).toBeNull();
		});

		await userEvent.click(get('actions'));
		await until(fixture, () => {
			expect(find('rename')).not.toBeNull();
		});
		await userEvent.click(get('rename'));
		await until(fixture, () => {
			expect(find('name')).not.toBeNull();
			expect(find('rename')).toBeNull();
		});
		await settle(fixture);
		expect(focused()).toBe('name');
		fixture.destroy();
	});

	describe('data-instant', () => {
		let fixture: ComponentFixture<NestedHost>;

		beforeEach(async () => {
			fixture = TestBed.createComponent(NestedHost);
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		async function openSubmenuTrigger(): Promise<void> {
			await userEvent.click(get('trigger'));
			await settle(fixture);
			await userEvent.keyboard('{ArrowDown}');
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => {
				expect(focused()).toBe('submenu-trigger');
			});
		}

		it('is absent when the menu is opened with a mouse click [menu-441]', async () => {
			await userEvent.click(get('trigger'));
			await settle(fixture);
			expect(get('popup').hasAttribute('data-instant')).toBe(false);
		});

		it('is "click" when the menu is opened with an arrow key [menu-442]', async () => {
			get('trigger').focus();
			await userEvent.keyboard('{ArrowDown}');
			await settle(fixture);
			expect(get('popup').getAttribute('data-instant')).toBe('click');
		});

		it('is "click" when a submenu is opened with an arrow key [menu-443]', async () => {
			await openSubmenuTrigger();
			await userEvent.keyboard('{ArrowRight}');
			await settle(fixture);
			expect(get('submenu-popup').getAttribute('data-instant')).toBe('click');
		});
	});
});
