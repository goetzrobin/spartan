import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { vi } from 'vitest';
import { type BrnMenuHighlightDetails, BrnMenuImports } from '../index';
import type { BrnMenuAutoHighlight } from './brn-menu-filter-types';
import { focused, get, settle, until } from './brn-menu-testing.test';

const EXIT = `
	@keyframes brn-submenu-filter-exit { to { opacity: 0; } }
	.exiting[data-ending-style] { animation: brn-submenu-filter-exit 10s linear forwards !important; }
`;

/** A filterable menu with one filterable submenu, which holds a plain one, and one plain submenu. */
@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div
				brnMenu
				brnMenuFilterProvider
				[autoHighlight]="parentAutoHighlight()"
				[defaultOpen]="true"
				[modal]="modal()"
				(itemHighlighted)="highlighted($event)"
			>
				<button brnMenuTrigger data-testid="trigger">Actions</button>
				<div brnMenuPopup *brnMenuPortal data-testid="popup">
					<input brnMenuInput aria-label="Filter actions" data-testid="input" />
					<button data-testid="extra" style="display: block">Edit</button>
					<div brnMenuList data-testid="list">
						@if (withFirst()) {
							<div brnMenuItem data-testid="first">First</div>
						}
						<div
							brnSubmenu
							brnMenuFilterProvider
							[autoHighlight]="autoHighlight()"
							[open]="folderOpen()"
							(openChange)="folderChanged($event)"
							(openChangeDetails)="folderAsked($event)"
						>
							<div
								brnSubmenuTrigger
								[delay]="0"
								[openOnHover]="openOnHover()"
								[label]="label()"
								data-testid="folder-trigger"
							>
								Move to folder
							</div>
							<div brnMenuPopup *brnMenuPortal data-testid="folder-popup">
								<input brnMenuInput aria-label="Filter folders" data-testid="folder-input" />
								<div brnMenuList>
									<div brnMenuItem data-testid="documents">Documents</div>
									<div brnSubmenu>
										<div brnSubmenuTrigger [delay]="0" data-testid="more-trigger">More folders</div>
										<div brnMenuPopup *brnMenuPortal data-testid="more-popup">
											<div brnMenuItem data-testid="archive">Archive</div>
										</div>
									</div>
								</div>
							</div>
						</div>
						<div brnSubmenu>
							<div brnSubmenuTrigger [delay]="0" data-testid="share-trigger">Share</div>
							<div brnMenuPopup *brnMenuPortal data-testid="share-popup" [class]="exiting()">
								<div brnMenuItem data-testid="email">Email</div>
								<div brnMenuItem data-testid="copy">Copy link</div>
							</div>
						</div>
						<div brnMenuItem data-testid="rename">{{ renameText() }}</div>
					</div>
				</div>
			</div>
		</div>
		<button data-testid="outside">Outside</button>
	`,
})
export class FilterParentHost {
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
	public readonly autoHighlight = signal<BrnMenuAutoHighlight>(false);
	public readonly parentAutoHighlight = signal<BrnMenuAutoHighlight>(false);
	public readonly modal = signal(false);
	public readonly renameText = signal('Rename');
	public readonly withFirst = signal(false);
	public readonly exiting = signal('');
	public readonly controlled = signal(false);
	public readonly folderOpen = signal<boolean | undefined>(undefined);

	public readonly openOnHover = signal(true);
	public readonly label = signal<string | undefined>(undefined);
	public readonly keepsFolder = signal(false);
	public readonly highlighted = vi.fn<(details: BrnMenuHighlightDetails) => void>();

	public folderAsked(details: BrnPopoverChangeDetails): void {
		if (this.keepsFolder() && !details.open) details.cancel();
	}

	public folderChanged(open: boolean): void {
		if (this.controlled()) this.folderOpen.set(open);
	}
}

/** A plain menu with a filterable submenu between two items. */
@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [defaultOpen]="true" [modal]="false" [loopFocus]="loopFocus()">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem data-testid="rename">Rename</div>
				<div brnSubmenu brnMenuFilterProvider [autoHighlight]="autoHighlight()">
					<div brnSubmenuTrigger [delay]="0" [openOnHover]="openOnHover()" data-testid="folder-trigger">
						Move to folder
					</div>
					<div brnMenuPopup *brnMenuPortal data-testid="folder-popup">
						<input brnMenuInput aria-label="Filter folders" data-testid="folder-input" />
						<div brnMenuList>
							<div brnMenuItem data-testid="documents">Documents</div>
							<div brnMenuItem data-testid="downloads">Downloads</div>
						</div>
					</div>
				</div>
				@if (withDelete()) {
					<div brnMenuItem [disabled]="deleteDisabled()" data-testid="delete">Delete</div>
				}
			</div>
		</div>
	`,
})
export class PlainParentHost {
	public readonly loopFocus = signal(true);
	public readonly autoHighlight = signal<BrnMenuAutoHighlight>(false);
	public readonly openOnHover = signal(true);
	public readonly withDelete = signal(true);
	public readonly deleteDisabled = signal(false);
}

export async function renderFilterParent(
	setUp: (host: FilterParentHost) => void = () => undefined,
): Promise<ComponentFixture<FilterParentHost>> {
	const fixture = TestBed.createComponent(FilterParentHost);
	setUp(fixture.componentInstance);
	const style = document.createElement('style');
	style.textContent = EXIT;
	fixture.nativeElement.append(style);
	await settle(fixture);
	await until(fixture, () => expect(focused()).toBe('input'));
	return fixture;
}

export async function renderPlainParent(
	setUp: (host: PlainParentHost) => void = () => undefined,
): Promise<ComponentFixture<PlainParentHost>> {
	const fixture = TestBed.createComponent(PlainParentHost);
	setUp(fixture.componentInstance);
	await settle(fixture);
	await until(fixture, () => expect(focused()).toBe('popup'));
	return fixture;
}

/** The test id of the item an input points at. */
export function pointedAt(input: string): string | null {
	const id = get(input).getAttribute('aria-activedescendant');
	if (id === null) return null;
	return document.getElementById(id)?.dataset['testid'] ?? `no element ${id}`;
}
