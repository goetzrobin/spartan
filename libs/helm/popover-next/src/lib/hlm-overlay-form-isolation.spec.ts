import {
	ChangeDetectionStrategy,
	Component,
	type EnvironmentProviders,
	type Provider,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
	signal,
	viewChild,
} from '@angular/core';
import { type ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { FormsModule, type NgForm } from '@angular/forms';
import { BrnAlertDialogImports } from '@spartan-ng/brain/alert-dialog-next';
import { BrnContextMenuImports } from '@spartan-ng/brain/context-menu-next';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { BrnHoverCardImports } from '@spartan-ng/brain/hover-card-next';
import { BrnMenuImports } from '@spartan-ng/brain/menu-next';
import { BrnMenubarImports } from '@spartan-ng/brain/menubar-next';
import { BrnNavigationMenuImports } from '@spartan-ng/brain/navigation-menu-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { BrnTooltipImports } from '@spartan-ng/brain/tooltip-next';

const changeDetectionModes: [string, (Provider | EnvironmentProviders)[]][] = [
	['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]],
	['zoneless', [provideZonelessChangeDetection()]],
];

const families = [
	'popover',
	'dialog',
	'alert dialog',
	'menu',
	'context menu',
	'menubar',
	'navigation menu',
	'tooltip',
	'hover card',
] as const;

@Component({
	imports: [
		FormsModule,
		BrnPopoverImports,
		BrnDialogImports,
		BrnAlertDialogImports,
		BrnMenuImports,
		BrnContextMenuImports,
		BrnMenubarImports,
		BrnNavigationMenuImports,
		BrnTooltipImports,
		BrnHoverCardImports,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form #outer="ngForm">
			<input name="outerField" ngModel />
			@switch (family()) {
				@case ('popover') {
					<div brnPopover [open]="true">
						<button brnPopoverTrigger>Open</button>
						<div brnPopoverContent *brnPopoverPortal><input data-testid="field" name="leak" ngModel /></div>
					</div>
				}
				@case ('dialog') {
					<div brnDialog [open]="true" [modal]="false">
						<div brnDialogContent *brnDialogPortal><input data-testid="field" name="leak" ngModel /></div>
					</div>
				}
				@case ('alert dialog') {
					<div brnAlertDialog [defaultOpen]="true">
						<div brnAlertDialogContent *brnAlertDialogPortal><input data-testid="field" name="leak" ngModel /></div>
					</div>
				}
				@case ('menu') {
					<div brnMenu [open]="true" [modal]="false">
						<button brnMenuTrigger>Edit</button>
						<div brnMenuContent *brnMenuPortal><input data-testid="field" name="leak" ngModel /></div>
					</div>
				}
				@case ('context menu') {
					<div brnContextMenu [open]="true" [modal]="false">
						<div brnContextMenuTrigger>Area</div>
						<div brnMenuContent *brnMenuPortal><input data-testid="field" name="leak" ngModel /></div>
					</div>
				}
				@case ('menubar') {
					<div brnMenubar>
						<div brnMenubarMenu [open]="true" [modal]="false">
							<button brnMenubarTrigger>File</button>
							<div brnMenuContent *brnMenuPortal><input data-testid="field" name="leak" ngModel /></div>
						</div>
					</div>
				}
				@case ('navigation menu') {
					<nav brnNavigationMenu [value]="'one'">
						<ul brnNavigationMenuList>
							<li brnNavigationMenuItem value="one">
								<button brnNavigationMenuTrigger>One</button>
								<ng-template brnNavigationMenuContent><input data-testid="field" name="leak" ngModel /></ng-template>
							</li>
						</ul>
						<div *brnNavigationMenuPortal brnNavigationMenuPopup><brn-navigation-menu-viewport /></div>
					</nav>
				}
				@case ('tooltip') {
					<div brnTooltip [open]="true">
						<button brnTooltipTrigger>Hint</button>
						<div brnTooltipContent *brnTooltipPortal><input data-testid="field" name="leak" ngModel /></div>
					</div>
				}
				@case ('hover card') {
					<div brnHoverCard [open]="true">
						<a brnHoverCardTrigger href="#card">Card</a>
						<div brnHoverCardContent *brnHoverCardPortal><input data-testid="field" name="leak" ngModel /></div>
					</div>
				}
			}
		</form>
	`,
})
class OverlayInForm {
	public readonly family = signal<(typeof families)[number]>('popover');
	public readonly outer = viewChild.required<NgForm>('outer');
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(changeDetectionModes)('overlay content and an outer ngForm (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	afterEach(() => {
		document.querySelectorAll('[data-testid="field"]').forEach((field) => field.remove());
	});

	it.each(families)('%s content does not join the outer form', async (family) => {
		const fixture = TestBed.createComponent(OverlayInForm);
		fixture.componentInstance.family.set(family);
		await settle(fixture);
		expect(document.querySelector('[data-testid="field"]')).not.toBeNull();
		expect(fixture.componentInstance.outer().value).toEqual({ outerField: '' });
		fixture.destroy();
	});
});
