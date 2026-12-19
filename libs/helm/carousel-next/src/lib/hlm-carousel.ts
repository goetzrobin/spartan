import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	ElementRef,
	inject,
	input,
	NgZone,
	type OnChanges,
	output,
	signal,
	viewChild,
} from '@angular/core';
import { BRN_TEXT_DIRECTION, type BrnOrientation, brnTextDirectionOf } from '@spartan-ng/brain/core';
import { classes } from '@spartan-ng/helm/utils';
import EmblaCarousel from 'embla-carousel';
import {
	HLM_CAROUSEL_NOT_STARTED,
	type HlmCarouselApi,
	hlmCarouselEmblaOptions,
	type HlmCarouselOptions,
	type HlmCarouselPlugin,
	hlmCarouselSnapshotEqual,
	hlmCarouselSnapshotOf,
} from './hlm-carousel-embla';

@Component({
	selector: 'hlm-carousel',
	exportAs: 'hlmCarousel',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'data-slot': 'carousel',
		role: 'region',
		'aria-roledescription': 'carousel',
		'(keydown)': '_onKeydown($event)',
	},
	template: `
		<div #viewport class="overflow-hidden">
			<ng-content select="[hlmCarouselContent],hlm-carousel-content" />
		</div>
		<ng-content />
	`,
})
export class HlmCarousel implements OnChanges {
	private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _providedDirection = inject(BRN_TEXT_DIRECTION, { optional: true });
	private readonly _zone = inject(NgZone);
	private readonly _viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
	private readonly _api = signal<HlmCarouselApi | null>(null);
	private readonly _snapshot = signal(HLM_CAROUSEL_NOT_STARTED, { equal: hlmCarouselSnapshotEqual });

	public readonly orientation = input<BrnOrientation>('horizontal');
	/** Embla's options. `axis` comes from `orientation`; `direction` defaults to the layout direction. */
	public readonly opts = input<HlmCarouselOptions | undefined>(undefined);
	public readonly plugins = input<HlmCarouselPlugin[] | undefined>(undefined);
	/** Emits the Embla API once Embla has started, in the browser. */
	public readonly setApi = output<HlmCarouselApi>();

	/** The Embla API; `null` until Embla starts, and always on the server. */
	public readonly api = this._api.asReadonly();
	public readonly canScrollPrev = computed(() => this._snapshot().canScrollPrev);
	public readonly canScrollNext = computed(() => this._snapshot().canScrollNext);
	public readonly currentSlide = computed(() => this._snapshot().selectedSnap);
	public readonly slideCount = computed(() => this._snapshot().snapCount);

	constructor() {
		classes(() => 'relative');

		afterNextRender(() => {
			const api = this._zone.runOutsideAngular(() =>
				EmblaCarousel(this._viewport().nativeElement, this._emblaOptions(), this._plugins()),
			);
			const read = (): void => {
				this._snapshot.set(hlmCarouselSnapshotOf(api));
			};
			api.on('select', read);
			api.on('reInit', read);
			read();
			this._api.set(api);
			this.setApi.emit(api);
		});

		inject(DestroyRef).onDestroy(() => {
			this._api()?.destroy();
		});
	}

	/** Embla takes new options and plugins only through reInit; before it starts there is nothing to do. */
	ngOnChanges(): void {
		const api = this._api();
		if (api === null) return;
		this._zone.runOutsideAngular(() => {
			api.reInit(this._emblaOptions(), this._plugins());
		});
	}

	public scrollPrev(): void {
		this._api()?.scrollPrev();
	}

	public scrollNext(): void {
		this._api()?.scrollNext();
	}

	protected _onKeydown(event: KeyboardEvent): void {
		if (event.key === 'ArrowLeft') {
			event.preventDefault();
			this.scrollPrev();
		} else if (event.key === 'ArrowRight') {
			event.preventDefault();
			this.scrollNext();
		}
	}

	private _emblaOptions(): HlmCarouselOptions {
		const direction = this._providedDirection?.() ?? brnTextDirectionOf(this._host);
		return hlmCarouselEmblaOptions(this.opts(), this.orientation(), direction);
	}

	private _plugins(): HlmCarouselPlugin[] {
		return this.plugins() ?? [];
	}
}
