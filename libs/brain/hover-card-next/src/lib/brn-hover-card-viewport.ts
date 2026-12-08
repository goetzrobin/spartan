import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	Directive,
	ElementRef,
	type OnInit,
	computed,
	inject,
	input,
	viewChild,
} from '@angular/core';
import { BrnPopover, brnPopoverInstant } from '@spartan-ng/brain/popover-next';
import { BrnHoverCard, type BrnHoverCardSnapshot } from './brn-hover-card';
import { BrnHoverCardContent } from './brn-hover-card-parts';
import {
	brnHoverCardContentKey,
	brnHoverCardMorphPhase,
	brnHoverCardPrevious,
	brnHoverCardTransitioning,
} from './model/brn-hover-card-viewport';

const OUTSIDE_CONTENT = 'BrnHoverCard: brnHoverCardViewport must be placed inside an element with brnHoverCardContent.';

function brnHoverCardViewportParent(card: BrnHoverCard | null, content: BrnHoverCardContent | null): BrnHoverCard {
	if (card === null || content === null) throw new Error(OUTSIDE_CONTENT);
	return card;
}

@Directive({ selector: '[brnHoverCardViewportSnapshot]' })
export class BrnHoverCardViewportSnapshot implements OnInit {
	public readonly snapshot = input.required<BrnHoverCardSnapshot>({ alias: 'brnHoverCardViewportSnapshot' });
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	ngOnInit(): void {
		this._element.replaceChildren(...this.snapshot());
	}
}

@Directive({ selector: '[brnHoverCardViewportCurrent]' })
export class BrnHoverCardViewportCurrent {
	constructor() {
		inject(BrnHoverCard).currentMounted();
	}
}

@Component({
	selector: '[brnHoverCardViewport],brn-hover-card-viewport',
	exportAs: 'brnHoverCardViewport',
	imports: [BrnHoverCardViewportSnapshot, BrnHoverCardViewportCurrent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"block"',
		'[style.position]': '"relative"',
		'[attr.data-transitioning]': '_transitioning() ? "" : null',
		'[attr.data-activation-direction]': '_card.viewport().direction',
		'[attr.data-instant]': '_instant()',
	},
	template: `
		@for (previous of _previous(); track previous.morph) {
			<div
				data-previous
				inert
				[brnHoverCardViewportSnapshot]="previous.snapshot"
				[style.position]="'absolute'"
				[style.--popup-width.px]="previous.width"
				[style.--popup-height.px]="previous.height"
				[attr.data-ending-style]="_phase() === 'ending' ? '' : null"
				#previous
			></div>
		}
		@for (current of _currents(); track current.key) {
			<div
				brnHoverCardViewportCurrent
				data-current
				[attr.data-starting-style]="_phase() === 'starting' ? '' : null"
				#current
			>
				<ng-content />
			</div>
		}
	`,
})
export class BrnHoverCardViewport {
	protected readonly _card = brnHoverCardViewportParent(
		inject(BrnHoverCard, { optional: true }),
		inject(BrnHoverCardContent, { optional: true }),
	);
	private readonly _popover = inject(BrnPopover);
	private readonly _current = viewChild<ElementRef<HTMLElement>>('current');
	private readonly _previousElement = viewChild<ElementRef<HTMLElement>>('previous');

	protected readonly _transitioning = computed(() => brnHoverCardTransitioning(this._card.viewport()));
	protected readonly _phase = computed(() => brnHoverCardMorphPhase(this._card.viewport()));
	protected readonly _previous = computed(() => brnHoverCardPrevious(this._card.viewport()));
	protected readonly _currents = computed(() => [
		{ key: brnHoverCardContentKey(this._card.viewport(), this._popover.owner().payload()) },
	]);
	protected readonly _instant = computed(() => brnPopoverInstant(this._popover.api.state()));

	constructor() {
		inject(DestroyRef).onDestroy(
			this._card.attachViewport({
				current: () => this._current()?.nativeElement ?? null,
				previous: () => this._previousElement()?.nativeElement ?? null,
			}),
		);
	}
}
