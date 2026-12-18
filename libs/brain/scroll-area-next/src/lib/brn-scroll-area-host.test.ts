import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { BrnOrientation } from '@spartan-ng/brain/core';
import { BrnScrollAreaImports } from '../index';
import type { BrnScrollAreaOverflowEdgeThreshold } from './brn-scroll-area-token';

export interface HostScrollbar {
	readonly orientation: BrnOrientation;
	readonly testId?: string;
	readonly keepMounted?: boolean;
	readonly style?: string;
	readonly thumb?: boolean;
	readonly thumbTestId?: string;
	readonly thumbStyle?: string;
}

export type HostContent = 'plain' | 'wrapped' | 'none' | 'snap-items' | 'snap-rows';

@Component({
	imports: [BrnScrollAreaImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="outside">outside</button>
		<div [style.display]="visible() ? 'block' : 'none'">
			<div
				brnScrollArea
				data-testid="root"
				[overflowEdgeThreshold]="threshold()"
				[style.width.px]="width()"
				[style.height.px]="height()"
				[style.direction]="direction()"
			>
				@if (viewport()) {
					<div
						brnScrollAreaViewport
						data-testid="viewport"
						[style]="viewportStyle()"
						[tabindex]="viewportTabIndex()"
						(pointerup)="viewportPointerUp()"
						(scroll)="viewportScroll()"
					>
						@switch (content()) {
							@case ('wrapped') {
								<div data-testid="sibling"></div>
								<div brnScrollAreaContent data-testid="content" [style]="contentStyle()">
									<div data-testid="inner" [style.width.px]="contentWidth()" [style.height.px]="contentHeight()"></div>
								</div>
							}
							@case ('plain') {
								<div data-testid="inner" [style.width.px]="contentWidth()" [style.height.px]="contentHeight()"></div>
							}
							@case ('snap-items') {
								<div style="display: flex">
									@for (item of items; track item) {
										<div style="flex-shrink: 0; width: 200px; height: 100px; scroll-snap-align: start"></div>
									}
								</div>
							}
							@case ('snap-rows') {
								@for (item of items; track item) {
									<div style="width: 1000px; height: 100px; scroll-snap-align: start"></div>
								}
							}
							@case ('none') {}
						}
					</div>
				}
				@for (bar of scrollbars(); track bar.orientation) {
					<div
						brnScrollAreaScrollbar
						[orientation]="bar.orientation"
						[keepMounted]="bar.keepMounted"
						[attr.data-testid]="bar.testId ?? 'scrollbar-' + bar.orientation"
						[style]="bar.style ?? ''"
					>
						@if (bar.thumb !== false) {
							<div
								brnScrollAreaThumb
								[attr.data-testid]="bar.thumbTestId ?? 'thumb-' + bar.orientation"
								[style]="bar.thumbStyle ?? ''"
								(pointermove)="thumbPointerMove()"
								(pointerup)="thumbPointerUp()"
							></div>
						}
					</div>
				}
				@if (corner()) {
					<div brnScrollAreaCorner data-testid="corner"></div>
				}
			</div>
		</div>
	`,
})
export class ScrollAreaHost {
	public readonly items = Array.from({ length: 10 }, (_, index) => index);
	public readonly visible = signal(true);
	public readonly width = signal<number | null>(200);
	public readonly height = signal<number | null>(200);
	public readonly direction = signal<'ltr' | 'rtl'>('ltr');
	public readonly threshold = signal<BrnScrollAreaOverflowEdgeThreshold | undefined>(undefined);
	public readonly viewport = signal(true);
	public readonly viewportStyle = signal('width: 100%; height: 100%');
	public readonly content = signal<HostContent>('plain');
	public readonly contentStyle = signal('');
	public readonly contentWidth = signal(1000);
	public readonly contentHeight = signal(1000);
	public readonly scrollbars = signal<readonly HostScrollbar[]>([]);
	public readonly corner = signal(false);
	public readonly thumbMoved = signal<() => void>(() => undefined);
	public readonly thumbReleased = signal<() => void>(() => undefined);
	public readonly viewportReleased = signal<() => void>(() => undefined);
	public readonly viewportScrolled = signal<() => void>(() => undefined);
	public readonly viewportTabIndex = signal<number | undefined>(undefined);

	public viewportScroll(): void {
		this.viewportScrolled()();
	}

	public thumbPointerMove(): void {
		this.thumbMoved()();
	}

	public thumbPointerUp(): void {
		this.thumbReleased()();
	}

	public viewportPointerUp(): void {
		this.viewportReleased()();
	}
}

export function createHost(configure: (host: ScrollAreaHost) => void = () => undefined) {
	const fixture = TestBed.createComponent(ScrollAreaHost);
	configure(fixture.componentInstance);
	return { fixture, host: fixture.componentInstance };
}

export const BOTH: readonly HostScrollbar[] = [{ orientation: 'vertical' }, { orientation: 'horizontal' }];
