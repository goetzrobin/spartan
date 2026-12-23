import { ChangeDetectionStrategy, Component, type DebugElement, signal, viewChild } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { expect, onTestFinished, vi } from 'vitest';
import { BrnMessageScrollerButton } from './brn-message-scroller-button';
import { BrnMessageScrollerContent } from './brn-message-scroller-content';
import { BRN_MESSAGE_SCROLLER_ENGINE, type BrnMessageScrollerEngine } from './brn-message-scroller-engine';
import { BrnMessageScrollerItem } from './brn-message-scroller-item';
import { BrnMessageScrollerProvider } from './brn-message-scroller-provider';
import { BrnMessageScrollerRoot } from './brn-message-scroller-root';
import { BrnMessageScrollerViewport } from './brn-message-scroller-viewport';
import type {
	BrnMessageScrollerDefaultScrollPosition,
	BrnMessageScrollerReleasedRoom,
} from './model/brn-message-scroller-model';

export interface FixtureMessage {
	readonly id: string;
	readonly anchor?: boolean;
	readonly height?: number;
	readonly key?: string;
}

export const FIVE_ROWS: readonly FixtureMessage[] = [
	{ id: '1', anchor: true, height: 100 },
	{ id: '2', height: 100 },
	{ id: '3', anchor: true, height: 100 },
	{ id: '4', height: 100 },
	{ id: '5', height: 100 },
];

@Component({
	imports: [
		BrnMessageScrollerProvider,
		BrnMessageScrollerRoot,
		BrnMessageScrollerViewport,
		BrnMessageScrollerContent,
		BrnMessageScrollerItem,
		BrnMessageScrollerButton,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMessageScrollerProvider
			[autoScroll]="autoScroll()"
			[defaultScrollPosition]="defaultScrollPosition()"
			[scrollEdgeThreshold]="scrollEdgeThreshold()"
			[scrollMargin]="scrollMargin()"
			[scrollPreviousItemPeek]="scrollPreviousItemPeek()"
			[releasedRoom]="releasedRoom()"
		>
			<div brnMessageScroller data-testid="root">
				<div
					brnMessageScrollerViewport
					data-testid="viewport"
					[preserveScrollOnPrepend]="preserveScrollOnPrepend()"
					[style.height.px]="viewportHeight()"
					style="overflow: auto; overflow-anchor: none"
				>
					<div
						brnMessageScrollerContent
						data-testid="content"
						style="display: flex; flex-direction: column"
						[style.padding-block.px]="contentPadding()"
					>
						@for (m of messages(); track m.key ?? m.id) {
							<div
								brnMessageScrollerItem
								[messageId]="m.id"
								[scrollAnchor]="m.anchor ?? false"
								[attr.data-testid]="'item-' + m.id"
								[style.height.px]="m.height ?? 80"
								style="flex-shrink: 0; overflow: clip"
							>
								{{ m.id }}
							</div>
						}
					</div>
				</div>
				<button brnMessageScrollerButton direction="end" data-testid="scroll-end">End</button>
				<button brnMessageScrollerButton direction="start" data-testid="scroll-start">Start</button>
			</div>
		</div>
	`,
})
export class MessageScrollerHost {
	public readonly provider = viewChild.required(BrnMessageScrollerProvider);
	public readonly messages = signal<readonly FixtureMessage[]>(FIVE_ROWS);
	public readonly autoScroll = signal<boolean | undefined>(true);
	public readonly defaultScrollPosition = signal<BrnMessageScrollerDefaultScrollPosition | undefined>(undefined);
	public readonly scrollEdgeThreshold = signal<number | undefined>(undefined);
	public readonly scrollMargin = signal<number | undefined>(undefined);
	public readonly scrollPreviousItemPeek = signal<number | undefined>(undefined);
	public readonly releasedRoom = signal<BrnMessageScrollerReleasedRoom | undefined>(undefined);
	public readonly preserveScrollOnPrepend = signal<boolean | undefined>(undefined);
	public readonly viewportHeight = signal(200);
	public readonly contentPadding = signal(0);
}

export function frame(): Promise<void> {
	return new Promise((resolve) => {
		requestAnimationFrame(() => {
			resolve();
		});
	});
}

export function holdTimers(): void {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
	onTestFinished(() => {
		vi.useRealTimers();
	});
}

export function endTheAutomaticScroll(view: {
	readonly fixture: { detectChanges(): void };
	getByTestId(id: string): HTMLElement;
}): void {
	vi.advanceTimersByTime(179);
	view.fixture.detectChanges();
	expect(view.getByTestId('root').hasAttribute('data-autoscrolling')).toBe(true);

	vi.advanceTimersByTime(1);
	view.fixture.detectChanges();
	expect(view.getByTestId('root').hasAttribute('data-autoscrolling')).toBe(false);
}

export async function settle(view: { detectChanges(): void; fixture: { whenStable(): Promise<unknown> } }) {
	for (let index = 0; index < 4; index += 1) {
		view.detectChanges();
		await view.fixture.whenStable();
		await frame();
	}
	view.detectChanges();
}

export interface SetupOverrides {
	readonly messages?: readonly FixtureMessage[];
	readonly autoScroll?: boolean;
	readonly defaultScrollPosition?: BrnMessageScrollerDefaultScrollPosition;
	readonly viewportHeight?: number;
	readonly scrollMargin?: number;
	readonly contentPadding?: number;
	readonly restoreMessageId?: string;
	readonly scrollPreviousItemPeek?: number;
}

export async function setup(overrides: SetupOverrides = {}) {
	const view = await render(MessageScrollerHost, { detectChangesOnRender: false, autoDetectChanges: false });
	const host = view.fixture.componentInstance;
	if (overrides.messages !== undefined) host.messages.set(overrides.messages);
	if (overrides.autoScroll !== undefined) host.autoScroll.set(overrides.autoScroll);
	if (overrides.defaultScrollPosition !== undefined) host.defaultScrollPosition.set(overrides.defaultScrollPosition);
	if (overrides.viewportHeight !== undefined) host.viewportHeight.set(overrides.viewportHeight);
	if (overrides.scrollMargin !== undefined) host.scrollMargin.set(overrides.scrollMargin);
	if (overrides.scrollPreviousItemPeek !== undefined) host.scrollPreviousItemPeek.set(overrides.scrollPreviousItemPeek);
	if (overrides.contentPadding !== undefined) host.contentPadding.set(overrides.contentPadding);
	if (overrides.restoreMessageId !== undefined) {
		view.detectChanges();
		host.provider().scrollToMessage(overrides.restoreMessageId);
	}
	await settle(view);
	const viewport = view.getByTestId('viewport');
	const content = view.getByTestId('content');
	return { ...view, host, scroller: host.provider(), viewport, content };
}

export function engineOf(view: { fixture: { debugElement: DebugElement } }): BrnMessageScrollerEngine {
	return view.fixture.debugElement
		.query(By.directive(BrnMessageScrollerProvider))
		.injector.get(BRN_MESSAGE_SCROLLER_ENGINE);
}
