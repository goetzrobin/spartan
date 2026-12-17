import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideChevronUp } from '@ng-icons/lucide';
import { BrnAccordionHeader, BrnAccordionTrigger } from '@spartan-ng/brain/accordion-next';
import { brnOptional, type BrnNativeButtonType } from '@spartan-ng/brain/core';
import { hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';

@Component({
	selector: 'hlm-accordion-trigger',
	exportAs: 'hlmAccordionTrigger',
	imports: [BrnAccordionHeader, BrnAccordionTrigger, NgIcon],
	providers: [provideIcons({ lucideChevronDown, lucideChevronUp })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<h3 brnAccordionHeader class="flex has-disabled:pointer-events-none has-disabled:opacity-50">
			<button
				brnAccordionTrigger
				data-slot="accordion-trigger"
				[id]="triggerId()"
				[type]="type()"
				[disabled]="disabled()"
				[class]="_computedTriggerClass()"
			>
				<ng-content />
				<ng-icon
					name="lucideChevronDown"
					data-slot="accordion-trigger-icon"
					class="spartan-accordion-trigger-icon pointer-events-none shrink-0 group-aria-expanded/accordion-trigger:hidden"
				/>
				<ng-icon
					name="lucideChevronUp"
					data-slot="accordion-trigger-icon"
					class="spartan-accordion-trigger-icon pointer-events-none shrink-0 group-aria-expanded/accordion-trigger:inline group-aria-[expanded=false]/accordion-trigger:hidden"
				/>
			</button>
		</h3>
	`,
})
export class HlmAccordionTrigger {
	public readonly triggerClass = input<ClassValue>('');
	public readonly triggerId = input<string | undefined, string | null | undefined>(undefined, {
		transform: brnOptional,
	});
	public readonly type = input<BrnNativeButtonType>('button');
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _computedTriggerClass = computed(() =>
		hlm(
			'spartan-accordion-trigger group/accordion-trigger relative flex flex-1 items-start justify-between border border-transparent transition-all outline-none',
			this.triggerClass(),
		),
	);
}
