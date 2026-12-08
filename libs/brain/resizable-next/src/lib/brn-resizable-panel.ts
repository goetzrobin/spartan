import {
	afterNextRender,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	output,
} from '@angular/core';
import { BrnIds } from '@spartan-ng/brain/core';
import { BRN_RESIZABLE_GROUP, type BrnResizablePanelRef } from './brn-resizable-token';
import { brnPanelCollapsed, brnPanelFallbackSize, brnPanelSizeReport } from './model/brn-resizable-derived';
import type { BrnPanelSizeReport } from './model/brn-resizable-model';
import { BRN_LAYOUT_TOTAL } from './model/brn-resizable-numbers';
import { type BrnPanelSize, brnSizeToPercent } from './model/brn-resizable-units';

export interface BrnPanelResize {
	readonly size: BrnPanelSizeReport;
	readonly previous: BrnPanelSizeReport | null;
	readonly id: string;
}

function panelSize(value: BrnPanelSize | null | undefined): BrnPanelSize | null {
	return value ?? null;
}

@Directive({
	selector: 'brn-resizable-panel, [brnResizablePanel]',
	exportAs: 'brnResizablePanel',
	host: {
		'[id]': 'panelId()',
		'[attr.data-panel]': 'panelId()',
		'[attr.data-panel-id]': 'panelId()',
		'[attr.data-testid]': 'panelId()',
		'[attr.data-panel-group-id]': '_group.groupId()',
		'[attr.data-panel-size]': 'size()',
		'data-slot': 'resizable-panel',
		'[style.flex-grow]': 'size()',
		'[style.flex-shrink]': '1',
		'[style.flex-basis]': '"0px"',
		'[style.overflow]': '"hidden"',
		'[style.min-width]': '"0px"',
		'[style.min-height]': '"0px"',
		'[style.max-width]': '"100%"',
		'[style.max-height]': '"100%"',
		'[style.pointer-events]': '_resizing() ? "none" : null',
	},
})
export class BrnResizablePanel implements BrnResizablePanelRef {
	protected readonly _group = inject(BRN_RESIZABLE_GROUP);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnIds).next('brn-resizable-panel-');

	public readonly id = input<string | null>(null);
	public readonly defaultSize = input<BrnPanelSize | null, BrnPanelSize | null | undefined>(null, {
		transform: panelSize,
	});
	public readonly minSize = input<BrnPanelSize>(0);
	public readonly maxSize = input<BrnPanelSize>(BRN_LAYOUT_TOTAL);
	public readonly collapsedSize = input<BrnPanelSize>(0);
	public readonly collapsible = input<boolean, unknown>(false, { transform: booleanAttribute });

	public readonly resized = output<BrnPanelResize>();

	public readonly panelId = computed(() => this.id() ?? this._generatedId);
	public readonly explicitId = computed(() => this.id() !== null);

	public readonly size = computed(() => {
		const size = this._group.currentLayout()[this.panelId()];
		return size ?? this._fallbackSize();
	});

	protected readonly _resizing = computed(() => this._group.state().interaction.kind === 'dragging');

	private readonly _fallbackSize = computed(() =>
		brnPanelFallbackSize(this.defaultSize(), this._group.sizeContext(this.element)),
	);

	constructor() {
		afterNextRender(() => this._group.send({ type: 'panel-rendered' }));
		inject(DestroyRef).onDestroy(() => this._group.send({ type: 'panel-removed', panel: this }));
	}

	public collapse(): void {
		this._group.send({ type: 'program-collapse', index: this._group.panelIndex(this) });
	}

	public expand(): void {
		this._group.send({ type: 'program-expand', index: this._group.panelIndex(this) });
	}

	public resize(size: BrnPanelSize): void {
		const percent = brnSizeToPercent(size, this._group.sizeContext(this.element));
		this._group.send({ type: 'program-resize', index: this._group.panelIndex(this), size: percent });
	}

	public getSize(): BrnPanelSizeReport {
		return brnPanelSizeReport(this.size(), this._group.state().groupSize);
	}

	public isCollapsed(): boolean {
		const constraints = this._group.constraints()[this._group.panelIndex(this)];
		return constraints !== undefined && brnPanelCollapsed(constraints, this.size());
	}
}
