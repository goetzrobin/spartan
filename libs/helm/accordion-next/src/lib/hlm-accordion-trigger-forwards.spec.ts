import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HlmAccordionImports } from '../index';

@Component({
	imports: [HlmAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmAccordion>
			<div hlmAccordionItem>
				<hlm-accordion-trigger [type]="type">Section</hlm-accordion-trigger>
				<hlm-accordion-content>Body</hlm-accordion-content>
			</div>
		</div>
	`,
})
class ForwardsHost {
	public readonly type = 'submit';
}

describe('HlmAccordionTrigger forwards', () => {
	it('forwards type to the trigger button', async () => {
		const fixture = TestBed.createComponent(ForwardsHost);
		fixture.detectChanges();
		await fixture.whenStable();
		expect(document.querySelector('[data-slot="accordion-trigger"]')?.getAttribute('type')).toBe('submit');
		fixture.destroy();
	});
});
