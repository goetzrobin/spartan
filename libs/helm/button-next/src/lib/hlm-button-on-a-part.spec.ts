import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmDialogImports } from '@spartan-ng/helm/dialog-next';
import { HlmPopoverImports } from '@spartan-ng/helm/popover-next';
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
