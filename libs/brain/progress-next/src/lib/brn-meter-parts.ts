import {
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	Directive,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { BrnIds, brnOptional } from '@spartan-ng/brain/core';
import { injectBrnMeter } from './brn-meter-token';

@Directive({
	selector: 'brn-meter-track, [brnMeterTrack]',
	exportAs: 'brnMeterTrack',
})
export class BrnMeterTrack {
	protected readonly _meter = injectBrnMeter();
}

@Directive({
	selector: 'brn-meter-indicator, [brnMeterIndicator]',
	exportAs: 'brnMeterIndicator',
	host: {
		'[style.inset-inline-start]': '_meter.indicatorStyle().insetInlineStart',
		'[style.height]': '_meter.indicatorStyle().height',
		'[style.width.%]': '_meter.indicatorStyle().widthPercent',
	},
})
export class BrnMeterIndicator {
	protected readonly _meter = injectBrnMeter();
}

@Directive({
	selector: 'brn-meter-label, [brnMeterLabel]',
	exportAs: 'brnMeterLabel',
	host: {
		role: 'presentation',
		'[id]': 'labelId()',
	},
})
export class BrnMeterLabel implements OnInit, OnChanges {
	private readonly _meter = injectBrnMeter();
	private readonly _generatedId = inject(BrnIds).next('brn-meter-label-');

	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptional });
	public readonly labelId = computed(() => this.id() ?? this._generatedId);

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._meter.send({ type: 'label-removed', labelId: this.labelId() });
		});
	}

	ngOnInit(): void {
		this._meter.send({ type: 'label-added', labelId: this.labelId() });
	}

	ngOnChanges(changes: SimpleChanges<BrnMeterLabel>): void {
		const id = changes.id;
		if (id === undefined || id.firstChange) return;
		this._meter.send({ type: 'label-id-changed', labelId: this.labelId() });
	}
}

@Directive({
	selector: '[brnMeterValueHost]',
	host: { 'aria-hidden': 'true' },
})
export class BrnMeterValueHost {
	public readonly text = injectBrnMeter().formattedValue;
}

@Component({
	selector: 'brn-meter-value, [brnMeterValue]',
	exportAs: 'brnMeterValue',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnMeterValueHost],
	template: '<ng-content>{{ text() }}</ng-content>',
})
export class BrnMeterValue {
	public readonly text = inject(BrnMeterValueHost).text;
}
