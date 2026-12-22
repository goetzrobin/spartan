import { ChangeDetectionStrategy, Component, computed, input, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMessageScrollerContent } from './brn-message-scroller-content';
import { type BrnMessageScrollerEngine } from './brn-message-scroller-engine';
import { BrnMessageScrollerItem } from './brn-message-scroller-item';
import { BrnMessageScrollerProvider } from './brn-message-scroller-provider';
import { BrnMessageScrollerRoot } from './brn-message-scroller-root';
import { engineOf, frame } from './brn-message-scroller-testing.test';
import { BrnMessageScrollerViewport } from './brn-message-scroller-viewport';

const SCROLLER = [
	BrnMessageScrollerProvider,
	BrnMessageScrollerRoot,
	BrnMessageScrollerViewport,
	BrnMessageScrollerContent,
	BrnMessageScrollerItem,
];

function range(count: number): readonly number[] {
	return Array.from({ length: count }, (_, index) => index);
}

@Component({
	selector: 'brn-perf-code-block',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<pre
			style="white-space: pre; overflow-x: auto; background: #f5f5f5; padding: 12px; margin: 8px 0; font: 13px monospace"
		><code>@for (line of _lines(); track line) {<div>@for (token of _tokens; track token) {<span [style.color]="token % 2 ? '#07a' : '#905'">tok{{ token }} </span>}</div>}</code></pre>
	`,
})
class CodeBlock {
	public readonly lines = input.required<number>();
	protected readonly _lines = computed(() => range(this.lines()));
	protected readonly _tokens = range(8);
}

@Component({
	selector: 'brn-perf-reply',
	imports: [CodeBlock],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 12px 16px; font-size: 14px; line-height: 1.6">
			<h2 style="font-size: 18px; margin: 0 0 8px">Reply {{ seed() }}</h2>
			@for (index of _paragraphs(); track index) {
				<p style="margin: 0 0 8px">{{ _paragraph(index) }}</p>
			}
			<ul style="margin: 0 0 8px; padding-left: 20px">
				@for (index of _items; track index) {
					<li>List item {{ index }} with some inline text.</li>
				}
			</ul>
			<brn-perf-code-block [lines]="12 + (seed() % 14)" />
			<table style="border-collapse: collapse; margin: 8px 0; width: 100%">
				<tbody>
					@for (row of _rows(); track row) {
						<tr>
							@for (cell of _cells; track cell) {
								<td style="border: 1px solid #ddd; padding: 6px">r{{ row }}c{{ cell }}</td>
							}
						</tr>
					}
				</tbody>
			</table>
		</div>
	`,
})
class HeavyReply {
	public readonly seed = input.required<number>();
	protected readonly _paragraphs = computed(() => range(2 + (this.seed() % 3)));
	protected readonly _rows = computed(() => range(4 + (this.seed() % 5)));
	protected readonly _items = range(5);
	protected readonly _cells = range(4);

	protected _paragraph(index: number): string {
		return `This is paragraph ${index} of a fairly long assistant reply that wraps across multiple lines so the layout engine has real flow work to do when the surrounding scroll position changes during a scroll. `.repeat(
			2,
		);
	}
}

@Component({
	selector: 'brn-perf-streaming-reply',
	imports: [CodeBlock],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 12px 16px; font-size: 14px; line-height: 1.6">
			@for (index of _chunks(); track index) {
				@if (index % 5 === 4) {
					<brn-perf-code-block [lines]="6" />
				} @else {
					<p style="margin: 0 0 8px">{{ _sentence(index) }}</p>
				}
			}
		</div>
	`,
})
class StreamingReply {
	public readonly chunks = input.required<number>();
	protected readonly _chunks = computed(() => range(this.chunks()));

	protected _sentence(index: number): string {
		return `Streaming sentence ${index} that adds height to the reply as it grows. `.repeat(2);
	}
}

@Component({
	imports: [SCROLLER],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMessageScrollerProvider #scroller="brnMessageScrollerProvider" defaultScrollPosition="start">
			<div brnMessageScroller>
				<div brnMessageScrollerViewport data-testid="viewport" style="height: 480px; overflow-y: auto">
					<div brnMessageScrollerContent data-testid="content" style="display: flex; flex-direction: column">
						@for (index of rows(); track index) {
							<div
								brnMessageScrollerItem
								[messageId]="'m' + index"
								[scrollAnchor]="index % 8 === 0"
								style="height: 48px; flex: none"
							>
								m{{ index }}
							</div>
						}
					</div>
				</div>
				<div data-testid="visibility">{{ scroller.visibility().currentAnchorId }}</div>
			</div>
		</div>
	`,
})
export class LightThread {
	public readonly provider = viewChild.required(BrnMessageScrollerProvider);
	public readonly count = signal(0);
	public readonly rows = computed(() => range(this.count()));
}

@Component({
	imports: [SCROLLER, HeavyReply],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMessageScrollerProvider #scroller="brnMessageScrollerProvider" defaultScrollPosition="start">
			<div brnMessageScroller>
				<div brnMessageScrollerViewport data-testid="viewport" style="height: 480px; overflow-y: auto">
					<div brnMessageScrollerContent data-testid="content" style="display: flex; flex-direction: column">
						@for (index of rows(); track index) {
							<div
								brnMessageScrollerItem
								[messageId]="'u' + index"
								[scrollAnchor]="true"
								style="flex: none; padding: 12px 16px; background: #fafafa"
							>
								Question {{ index }}: how does this work?
							</div>
							<div brnMessageScrollerItem [messageId]="'a' + index" style="flex: none">
								<brn-perf-reply [seed]="index" />
							</div>
						}
					</div>
				</div>
				<div data-testid="visibility">{{ scroller.visibility().currentAnchorId }}</div>
			</div>
		</div>
	`,
})
export class HeavyThread {
	public readonly provider = viewChild.required(BrnMessageScrollerProvider);
	public readonly count = signal(0);
	public readonly rows = computed(() => range(this.count()));
}

@Component({
	imports: [SCROLLER, HeavyReply, StreamingReply],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMessageScrollerProvider [autoScroll]="true" defaultScrollPosition="end">
			<div brnMessageScroller>
				<div brnMessageScrollerViewport data-testid="viewport" style="height: 480px; overflow-y: auto">
					<div brnMessageScrollerContent style="display: flex; flex-direction: column">
						@for (index of rows(); track index) {
							<div
								brnMessageScrollerItem
								[messageId]="'u' + index"
								[scrollAnchor]="true"
								style="flex: none; padding: 12px 16px; background: #fafafa"
							>
								Question {{ index }}
							</div>
							<div brnMessageScrollerItem [messageId]="'a' + index" style="flex: none">
								<brn-perf-reply [seed]="index" />
							</div>
						}
						<div brnMessageScrollerItem messageId="streaming" style="flex: none">
							<brn-perf-streaming-reply [chunks]="chunks()" />
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
export class ScrollerStream {
	public readonly count = signal(0);
	public readonly chunks = signal(1);
	public readonly rows = computed(() => range(this.count()));
}

@Component({
	imports: [HeavyReply, StreamingReply],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="viewport" style="height: 480px; overflow-y: auto">
			<div style="display: flex; flex-direction: column">
				@for (index of rows(); track index) {
					<div style="padding: 12px 16px; background: #fafafa">Question {{ index }}</div>
					<div><brn-perf-reply [seed]="index" /></div>
				}
				<div><brn-perf-streaming-reply [chunks]="chunks()" /></div>
			</div>
		</div>
	`,
})
export class PlainStream {
	public readonly count = signal(0);
	public readonly chunks = signal(1);
	public readonly rows = computed(() => range(this.count()));
}

export interface PerfThread<Host> {
	readonly fixture: ComponentFixture<Host>;
	readonly viewport: HTMLElement;
}

export async function mountThread<Host extends LightThread | HeavyThread | ScrollerStream | PlainStream>(
	host: new () => Host,
	count: number,
): Promise<PerfThread<Host>> {
	const fixture = TestBed.createComponent(host);
	fixture.componentInstance.count.set(count);
	for (let pass = 0; pass < 3; pass += 1) {
		fixture.detectChanges();
		await fixture.whenStable();
		await frame();
	}
	const viewport = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[data-testid="viewport"]');
	if (viewport === null) throw new Error('the thread rendered no viewport');
	return { fixture, viewport };
}

export function engineOfThread(fixture: ComponentFixture<unknown>): BrnMessageScrollerEngine {
	return engineOf({ fixture });
}

export function percentile(values: readonly number[], percent: number): number {
	const sorted = [...values].sort((a, b) => a - b);
	return sorted[Math.min(sorted.length - 1, Math.floor((percent / 100) * sorted.length))] ?? 0;
}

export function median(values: readonly number[]): number {
	return percentile(values, 50);
}

export function timed(run: () => void): number {
	const start = performance.now();
	run();
	return performance.now() - start;
}
