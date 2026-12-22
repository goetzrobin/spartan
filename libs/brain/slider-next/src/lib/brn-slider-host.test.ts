import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { BrnOrientation, BrnTextDirection } from '@spartan-ng/brain/core';
import { BrnSliderImports } from '../index';
import type { BrnSliderChangeDetails, BrnSliderCommitDetails } from './brn-slider-runner';
import { settle } from './brn-slider-testing.test';
import type { BrnSliderThumbCollision } from './model/brn-slider-collision';
import type { BrnSliderRangeDrag, BrnSliderThumbAlignment } from './model/brn-slider-model';
import type { BrnSliderNumericValue } from './model/brn-slider-numbers';

type Value = BrnSliderNumericValue | null;

@Component({
	selector: 'brn-test-slider',
	imports: [BrnSliderImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSliderRoot
			data-testid="root"
			[value]="value()"
			[defaultValue]="defaultValue()"
			[min]="min()"
			[max]="max()"
			[step]="step()"
			[largeStep]="largeStep()"
			[minStepsBetweenValues]="minSteps()"
			[orientation]="orientation()"
			[thumbCollisionBehavior]="collision()"
			[thumbAlignment]="alignment()"
			[rangeDrag]="rangeDrag()"
			[inverted]="inverted()"
			[disabled]="disabled()"
			[format]="format()"
			[locale]="locale()"
			[dir]="dir()"
			[aria-labelledby]="labelledBy()"
			[name]="name()"
			(valueChange)="changed($event)"
			(valueChangeDetails)="changeDetailed($event)"
			(valueCommitted)="commits.push($event)"
			(valueCommittedDetails)="commitDetails.push($event)"
		>
			<output brnSliderValue data-testid="value"></output>
			<div brnSliderControl data-testid="control" [style]="controlStyle()">
				<div brnSliderTrack data-testid="track"><div brnSliderIndicator data-testid="indicator"></div></div>
				@for (index of thumbIndexes(); track index) {
					<div
						brnSliderThumb
						data-testid="thumb"
						style="display: block; width: 10px; height: 10px"
						[disabled]="disabledThumbs().includes(index)"
					></div>
				}
			</div>
		</div>
	`,
})
export class BrnTestSlider {
	public readonly value = signal<Value | undefined>(undefined);
	public readonly defaultValue = signal<Value>(null);
	public readonly min = signal<number | undefined>(undefined);
	public readonly max = signal<number | undefined>(undefined);
	public readonly step = signal<number | undefined>(undefined);
	public readonly largeStep = signal<number | undefined>(undefined);
	public readonly minSteps = signal<number | undefined>(undefined);
	public readonly orientation = signal<BrnOrientation | undefined>(undefined);
	public readonly collision = signal<BrnSliderThumbCollision | undefined>(undefined);
	public readonly alignment = signal<BrnSliderThumbAlignment | undefined>(undefined);
	public readonly rangeDrag = signal<BrnSliderRangeDrag | undefined>(undefined);
	public readonly inverted = signal<boolean | undefined>(undefined);
	public readonly disabled = signal(false);
	public readonly format = signal<Intl.NumberFormatOptions | undefined>(undefined);
	public readonly locale = signal<string | undefined>(undefined);
	public readonly dir = signal<BrnTextDirection | undefined>(undefined);
	public readonly labelledBy = signal<string | undefined>(undefined);
	public readonly name = signal<string | undefined>(undefined);
	public readonly thumbCount = signal(1);
	public readonly disabledThumbs = signal<readonly number[]>([]);
	public readonly roundTrip = signal(true);
	public readonly cancelWhen = signal<((value: BrnSliderNumericValue | null) => boolean) | null>(null);
	public readonly controlStyle = computed(() =>
		this.orientation() === 'vertical'
			? 'position: relative; display: block; width: 20px; height: 100px'
			: 'position: relative; display: block; width: 100px; height: 20px',
	);
	public readonly thumbIndexes = computed(() => Array.from({ length: this.thumbCount() }, (_, index) => index));
	public readonly changes: Value[] = [];
	public readonly details: BrnSliderChangeDetails[] = [];
	public readonly commits: BrnSliderNumericValue[] = [];
	public readonly commitDetails: BrnSliderCommitDetails[] = [];

	protected changed(value: Value): void {
		this.changes.push(value);
		if (this.value() !== undefined && this.roundTrip()) this.value.set(value);
	}

	protected changeDetailed(details: BrnSliderChangeDetails): void {
		this.details.push(details);
		if (this.cancelWhen()?.(details.value) === true) details.cancel();
	}
}

export async function renderSlider(configure: (host: BrnTestSlider) => void = () => undefined) {
	const fixture = TestBed.createComponent(BrnTestSlider);
	configure(fixture.componentInstance);
	await settle(fixture);
	return { fixture, host: fixture.componentInstance, update: () => settle(fixture) };
}
