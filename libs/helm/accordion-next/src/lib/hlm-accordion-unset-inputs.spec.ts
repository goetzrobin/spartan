import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmAccordionImports, HlmAccordionTrigger } from '../index';

@Component({
	imports: [HlmAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmAccordion>
			<div hlmAccordionItem>
				<hlm-accordion-trigger [triggerId]="unset">Section</hlm-accordion-trigger>
				<hlm-accordion-content>Body</hlm-accordion-content>
			</div>
		</div>
	`,
})
class UnsetHost {
	public readonly unset = null;
	public readonly trigger = viewChild.required(HlmAccordionTrigger);
}

describe('unset helm accordion inputs', () => {
	it('reads triggerId as undefined with null from the template, and the button keeps its own id', async () => {
		const fixture = TestBed.createComponent(UnsetHost);
		fixture.detectChanges();
		await fixture.whenStable();
		expect(fixture.componentInstance.trigger().triggerId()).toBeUndefined();
		expect(document.querySelector('[data-slot="accordion-trigger"]')?.id).toMatch(/^brn-accordion-trigger-/);
		fixture.destroy();
	});
});
