import {
	afterNextRender,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	DOCUMENT,
	ElementRef,
	inject,
	input,
	type OnChanges,
	output,
	type SimpleChanges,
} from '@angular/core';
import { BrnIds, brnOptionalId } from '@spartan-ng/brain/core';
import { brnPanelMetricsOf } from './brn-resizable-dom';
import { brnWarnPanelStyle } from './brn-resizable-style-warning';
import { BRN_RESIZABLE_GROUP, type BrnResizablePanelRef } from './brn-resizable-token';
import { brnDragging, brnPanelSizeOf } from './model/brn-resizable-derived';
import type { BrnPanelSizeReport } from './model/brn-resizable-model';
import type { BrnPanelInputs, BrnPanelSize } from './model/brn-resizable-units';
import { brnPanelCollapsedOf, brnPanelReportOf } from './model/brn-resizable-views';

export interface BrnPanelResize {
	readonly size: BrnPanelSizeReport;
	readonly previous: BrnPanelSizeReport | null;
	readonly id: string;
}

const NO_SIZE = '0%';
const FULL_SIZE = '100%';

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
export class BrnResizablePanel implements BrnResizablePanelRef, OnChanges {
	protected readonly _group = inject(BRN_RESIZABLE_GROUP);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _document = inject(DOCUMENT);
	private readonly _generatedId = inject(BrnIds).next('brn-resizable-panel-');

	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptionalId });
	public readonly defaultSize = input<BrnPanelSize | null, BrnPanelSize | null | undefined>(null, {
		transform: panelSize,
	});
	public readonly minSize = input<BrnPanelSize>(NO_SIZE);
	public readonly maxSize = input<BrnPanelSize>(FULL_SIZE);
	public readonly collapsedSize = input<BrnPanelSize>(NO_SIZE);
	public readonly collapsible = input<boolean, unknown>(false, { transform: booleanAttribute });

	public readonly resized = output<BrnPanelResize>();

	public readonly panelId = computed(() => this.id() ?? this._generatedId);
	public readonly explicitId = computed(() => this.id() !== undefined);
	public readonly inputs = computed<BrnPanelInputs>(() => ({
		panelId: this.panelId(),
		collapsible: this.collapsible(),
		defaultSize: this.defaultSize(),
		minSize: this.minSize(),
		maxSize: this.maxSize(),
		collapsedSize: this.collapsedSize(),
	}));

	public readonly size = computed(() => brnPanelSizeOf(this._group.state(), this.inputs()));

	protected readonly _resizing = computed(() => brnDragging(this._group.state()));

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._group.send({ type: 'panel-removed', panel: this });
		});
		this._group.send({ type: 'panel-announced', panel: this });
		afterNextRender(() => {
			if (typeof ngDevMode === 'undefined' || ngDevMode) {
				brnWarnPanelStyle(this._document, this.element, this._group.options().orientation, this.size());
			}
			this._group.send({
				type: 'panel-added',
				panel: this,
				inputs: this.inputs(),
				metrics: brnPanelMetricsOf(this._document, this.element),
				offsets: this._group.offsetsWith(this),
			});
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnResizablePanel>): void {
		const changed = Object.values(changes).some((change) => !change.firstChange);
		if (changed) this._group.send({ type: 'panel-input-changed', panel: this, inputs: this.inputs() });
	}

	public collapse(): void {
		this._group.send({ type: 'program-collapse', panel: this });
	}

	public expand(): void {
		this._group.send({ type: 'program-expand', panel: this });
	}

	public resize(size: BrnPanelSize): void {
		this._group.send({ type: 'program-resize', panel: this, size });
	}

	public getSize(): BrnPanelSizeReport {
		return brnPanelReportOf(this._group.state(), this.inputs());
	}

	public isCollapsed(): boolean {
		return brnPanelCollapsedOf(this._group.state(), this, this.inputs());
	}
}
