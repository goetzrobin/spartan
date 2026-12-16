import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronRight } from '@ng-icons/lucide';
import { BRN_PAGINATION, brnPaginationControlDisabled, BrnPaginationNext } from '@spartan-ng/brain/pagination-next';
import type { ButtonVariants } from '@spartan-ng/helm/button';
import { hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';
import { HlmPaginationLink } from './hlm-pagination-link';
import { injectHlmPaginationSettings } from './hlm-pagination.token';

@Component({
	selector: 'hlm-pagination-next',
	exportAs: 'hlmPaginationNext',
	imports: [HlmPaginationLink, BrnPaginationNext, NgIcon],
	providers: [provideIcons({ lucideChevronRight })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (link() === undefined) {
			<button
				type="button"
				hlmPaginationLink
				brnPaginationNext
				[class]="_computedClass()"
				[size]="_size()"
				[disabled]="disabled()"
				[attr.aria-label]="settings.nextAriaLabel()"
			>
				<span [class]="_labelClass()">{{ settings.nextLabel() }}</span>
				<ng-icon name="lucideChevronRight" class="spartan-rtl-flip" />
			</button>
		} @else {
			<a
				hlmPaginationLink
				brnPaginationNext
				[class]="_computedClass()"
				[link]="_link()"
				[queryParams]="queryParams()"
				[queryParamsHandling]="queryParamsHandling()"
				[size]="_size()"
				[disabled]="disabled()"
				[attr.aria-label]="settings.nextAriaLabel()"
			>
				<span [class]="_labelClass()">{{ settings.nextLabel() }}</span>
				<ng-icon name="lucideChevronRight" class="spartan-rtl-flip" />
			</a>
		}
	`,
})
export class HlmPaginationNext {
	private readonly _pagination = inject(BRN_PAGINATION);

	public readonly userClass = input<ClassValue>('', { alias: 'class' });
	/** The link that shows the next page, when the page lives in the URL. */
	public readonly link = input<RouterLink['routerLink']>();
	/** The query parameters of the link. */
	public readonly queryParams = input<RouterLink['queryParams']>();
	/** How the link handles the current query parameters. */
	public readonly queryParamsHandling = input<RouterLink['queryParamsHandling']>();
	/** Disables this control on its own; it is also disabled at the end and with the pagination. */
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	/** The accessible name of the control. */
	public readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
	/** The visible text of the control. */
	public readonly text = input<string | undefined>(undefined);
	/** Whether the control shows only its icon. */
	public readonly iconOnly = input<boolean, unknown>(false, { transform: booleanAttribute });
	/** The label and the accessible name that apply: the input, or the config. */
	public readonly settings = injectHlmPaginationSettings({
		nextLabel: this.text,
		nextAriaLabel: this.ariaLabel,
	});

	protected readonly _labelClass = computed(() => (this.iconOnly() ? 'sr-only' : 'hidden sm:block'));
	protected readonly _size = computed<ButtonVariants['size']>(() => (this.iconOnly() ? 'icon' : 'default'));
	protected readonly _computedClass = computed(() =>
		hlm(!this.iconOnly() && 'spartan-pagination-next', this.userClass()),
	);
	protected readonly _link = computed(() =>
		brnPaginationControlDisabled(this.disabled(), this._pagination.disabled(), this._pagination.lastPage())
			? undefined
			: this.link(),
	);
}
