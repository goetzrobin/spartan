import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog-next';
import { HlmCollapsibleImports } from '@spartan-ng/helm/collapsible-next';
import { HlmDialogImports } from '@spartan-ng/helm/dialog-next';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu-next';
import { HlmPopoverImports } from '@spartan-ng/helm/popover-next';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group-next';
import { HlmToggleImports } from '@spartan-ng/helm/toggle-next';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip-next';
import { HlmButtonImports } from '../index';

@Component({
	selector: 'hlm-test-parts',
	imports: [HlmButtonImports, HlmDialogImports, HlmPopoverImports, HlmTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="submitted($event)">
			<hlm-dialog>
				<button hlmDialogTrigger data-type="button">Plain</button>
				<button hlmDialogTrigger hlmBtn data-type="button">Styled</button>
				<button hlmDialogTrigger hlmBtn type="submit" data-type="submit">Submit</button>
				<button hlmDialogTrigger hlmBtn [type]="type()" data-type="submit">Bound</button>
			</hlm-dialog>
			<hlm-popover>
				<button hlmPopoverTrigger data-type="button">Plain</button>
				<button hlmPopoverTrigger hlmBtn type="submit" data-type="submit">Submit</button>
			</hlm-popover>
			<div hlmTooltip>
				<button hlmTooltipTrigger data-type="button">Plain</button>
				<button hlmTooltipTrigger type="submit" data-type="submit">Submit</button>
				<button hlmTooltipTrigger hlmBtn [type]="type()" data-type="submit">Bound</button>
			</div>
		</form>
	`,
})
class Parts {
	public readonly type = signal<'submit'>('submit');
	public readonly count = signal(0);

	protected submitted(event: Event): void {
		event.preventDefault();
		this.count.update((count) => count + 1);
	}
}

describe('a helm part on a button in a form', () => {
	it('submits it only with the type submit, also when it is styled as a button', async () => {
		const fixture = TestBed.createComponent(Parts);
		await fixture.whenStable();
		const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-type]')];

		expect(buttons).toHaveLength(9);
		for (const button of buttons) {
			const before = fixture.componentInstance.count();
			button.click();
			expect(button.getAttribute('type')).toBe(button.dataset['type']);
			expect(fixture.componentInstance.count() - before).toBe(button.dataset['type'] === 'submit' ? 1 : 0);
		}
	});
});

@Component({
	selector: 'hlm-test-typed-parts',
	imports: [
		HlmAlertDialogImports,
		HlmButtonImports,
		HlmCollapsibleImports,
		HlmDropdownMenuImports,
		HlmToggleGroupImports,
		HlmToggleImports,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button hlmBtn data-type="button">x</button>
		<button hlmBtn [attr.type]="type()" data-type="submit">x</button>
		<button hlmToggle data-type="button">x</button>
		<button hlmToggle [attr.type]="type()" data-type="submit">x</button>
		<button hlmToggle [type]="type()" data-type="submit">x</button>
		<hlm-toggle-group>
			<button hlmToggleGroupItem value="a" data-type="button">x</button>
			<button hlmToggleGroupItem value="b" [attr.type]="type()" data-type="submit">x</button>
			<button hlmToggleGroupItem value="c" type="submit" data-type="submit">x</button>
		</hlm-toggle-group>
		<hlm-collapsible>
			<button hlmCollapsibleTrigger data-type="button">x</button>
			<button hlmCollapsibleTrigger [attr.type]="type()" data-type="submit">x</button>
			<button hlmCollapsibleTrigger [type]="type()" data-type="submit">x</button>
		</hlm-collapsible>
		<ng-container hlmDropdownMenu>
			<button hlmDropdownMenuTrigger data-type="button">x</button>
			<button hlmDropdownMenuTrigger hlmBtn [attr.type]="type()" data-type="submit">x</button>
			<button hlmDropdownMenuTrigger [type]="type()" data-type="submit">x</button>
		</ng-container>
		<hlm-alert-dialog defaultOpen>
			<hlm-alert-dialog-content *hlmAlertDialogPortal>
				<button hlmAlertDialogCancel data-type="button">x</button>
				<button hlmAlertDialogCancel [attr.type]="type()" data-type="submit">x</button>
				<button hlmAlertDialogCancel [type]="type()" data-type="submit">x</button>
				<button hlmAlertDialogAction data-type="button">x</button>
				<button hlmAlertDialogAction [attr.type]="type()" data-type="submit">x</button>
				<button hlmAlertDialogAction [type]="type()" data-type="submit">x</button>
				<button hlmAlertDialogAction type="submit" data-type="submit">x</button>
			</hlm-alert-dialog-content>
		</hlm-alert-dialog>
	`,
})
class TypedParts {
	public readonly type = signal<'submit'>('submit');
}

describe('the type of a helm part', () => {
	it('is button, unless the app writes or binds another one', async () => {
		await TestBed.createComponent(TypedParts).whenStable();
		await expect.poll(() => document.querySelectorAll('[data-type]').length).toBe(21);

		for (const button of document.querySelectorAll<HTMLButtonElement>('[data-type]')) {
			expect(button.getAttribute('type'), button.outerHTML).toBe(button.dataset['type']);
		}
	});
});
