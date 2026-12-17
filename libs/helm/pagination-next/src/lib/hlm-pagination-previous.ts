import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft } from '@ng-icons/lucide';
import { BRN_PAGINATION, brnPaginationControlDisabled, BrnPaginationPrevious } from '@spartan-ng/brain/pagination-next';
import type { ButtonVariants } from '@spartan-ng/helm/button';
import { hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';
import { HlmPaginationLink } from './hlm-pagination-link';
import { injectHlmPaginationSettings } from './hlm-pagination.token';

@Component({
	selector: 'hlm-pagination-previous',
	exportAs: 'hlmPaginationPrevious',
	imports: [HlmPaginationLink, BrnPaginationPrevious, NgIcon],
	providers: [provideIcons({ lucideChevronLeft })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (link() === undefined) {
			<button
				type="button"
				hlmPaginationLink
				brnPaginationPrevious
				[class]="_computedClass()"
				[size]="_size()"
				[disabled]="disabled()"
				[attr.aria-label]="settings.previousAriaLabel()"
			>
				<ng-icon name="lucideChevronLeft" class="spartan-rtl-flip" />
				<span [class]="_labelClass()">{{ settings.previousLabel() }}</span>
			</button>
		} @else {
			<a
				hlmPaginationLink
				brnPaginationPrevious
				[class]="_computedClass()"
				[link]="_link()"
				[queryParams]="queryParams()"
				[queryParamsHandling]="queryParamsHandling()"
				[size]="_size()"
				[disabled]="disabled()"
				[attr.aria-label]="settings.previousAriaLabel()"
			>
				<ng-icon name="lucideChevronLeft" class="spartan-rtl-flip" />
				<span [class]="_labelClass()">{{ settings.previousLabel() }}</span>
			</a>
		}
	`,
})
export class HlmPaginationPrevious {
	private readonly _pagination = inject(BRN_PAGINATION);

	public readonly userClass = input<ClassValue>('', { alias: 'class' });
	/** The link that shows the previous page, when the page lives in the URL. */
	public readonly link = input<RouterLink['routerLink']>();
	/** The query parameters of the link. */
	public readonly queryParams = input<RouterLink['queryParams']>();
	/** How the link handles the current query parameters. */
	public readonly queryParamsHandling = input<RouterLink['queryParamsHandling']>();
	/** Disables this control on its own; it is also disabled at the start and with the pagination. */
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	/** The accessible name of the control. */
	public readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
	/** The visible text of the control. */
	public readonly text = input<string | undefined>(undefined);
	/** Whether the control shows only its icon. */
	public readonly iconOnly = input<boolean, unknown>(false, { transform: booleanAttribute });
	/** The label and the accessible name that apply: the input, or the config. */
	public readonly settings = injectHlmPaginationSettings({
		previousLabel: this.text,
		previousAriaLabel: this.ariaLabel,
	});

	protected readonly _labelClass = computed(() =>
		this.iconOnly() ? 'sr-only' : 'spartan-pagination-previous-text hidden sm:block',
	);
	protected readonly _size = computed<ButtonVariants['size']>(() => (this.iconOnly() ? 'icon' : 'default'));
	protected readonly _computedClass = computed(() =>
		hlm(!this.iconOnly() && 'spartan-pagination-previous', this.userClass()),
	);
	protected readonly _link = computed(() =>
		brnPaginationControlDisabled(this.disabled(), this._pagination.disabled(), this._pagination.firstPage())
			? undefined
			: this.link(),
	);
}
