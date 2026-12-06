import { AsyncPipe, JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnSliderImports } from '@spartan-ng/brain/slider';
import { HlmButton, HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmSliderImports } from '@spartan-ng/helm/slider';
import { argsToTemplate, defineStories, type Story } from '../src/story';

interface BrnSliderStoryArgs {
	value: number[];
	disabled: boolean;
	min: number;
	max: number;
	step: number;
	minStepsBetweenThumbs: number;
	inverted: boolean;
	orientation: 'horizontal' | 'vertical';
	showTicks: boolean;
	maxTicks: number;
	tickLabelInterval: number;
	draggableRange: boolean;
	draggableRangeOnly: boolean;
}

@Component({
	selector: 'slider-validation-tester',
	imports: [HlmSliderImports, HlmFieldImports, ReactiveFormsModule, HlmButtonImports],

	template: `
		<form [formGroup]="form" class="max-w-lg space-y-3">
			<div hlmField>
				<label hlmFieldLabel>Temperature</label>
				<hlm-slider formControlName="temperature" [min]="0" [max]="100"></hlm-slider>
				<hlm-field-error>Set the temperature before continuing.</hlm-field-error>
			</div>

			<div class="flex gap-2">
				<button hlmBtn type="button" (click)="form.markAllAsTouched()">Validate</button>
				<button hlmBtn variant="outline" type="button" (click)="form.reset()">Reset</button>
			</div>
		</form>
	`,
})
class SliderValidationTester {
	public readonly form = inject(FormBuilder).group({
		temperature: [[0], Validators.min(100)],
	});
}

export default defineStories<BrnSliderStoryArgs>({
	title: 'Slider',
	args: {
		value: [0],
		disabled: false,
		min: 0,
		max: 100,
		step: 1,
		minStepsBetweenThumbs: 0,
		inverted: false,
		orientation: 'horizontal',
		showTicks: false,
		maxTicks: 25,
		tickLabelInterval: 2,
		draggableRange: false,
		draggableRangeOnly: false,
	},
	imports: [
		AsyncPipe,
		JsonPipe,
		FormsModule,
		ReactiveFormsModule,
		HlmSliderImports,
		BrnSliderImports,
		HlmButton,
		SliderValidationTester,
	],
});

export const Default: Story<BrnSliderStoryArgs> = {
	args: {
		value: [0],
	},
	render: (args) => ({
		props: { ...args },
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} (valueChange)="value = $event" />

			<div>{{value}}</div>
		`,
	}),
};

export const Range: Story<BrnSliderStoryArgs> = {
	args: {
		value: [20, 50],
	},
	render: ({ ...args }) => ({
		props: args,
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} (valueChange)="value = $event" />

			<div>{{value}}</div>
		`,
	}),
};

export const Disabled: Story<BrnSliderStoryArgs> = {
	args: {
		value: [50],
		disabled: true,
	},
	render: ({ ...args }) => ({
		props: args,
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} />
		`,
	}),
};

export const Min: Story<BrnSliderStoryArgs> = {
	args: {
		min: 10,
	},
	render: ({ ...args }) => ({
		props: args,
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} (valueChange)="value = $event" />

			<div>{{value}}</div>
		`,
	}),
};

export const Max: Story<BrnSliderStoryArgs> = {
	args: {
		value: [0],
		max: 75,
	},
	render: ({ ...args }) => ({
		props: args,
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} (valueChange)="value = $event" />

			<div>{{value}}</div>
		`,
	}),
};

export const MinMax: Story<BrnSliderStoryArgs> = {
	args: {
		min: 10,
		max: 90,
	},
	render: ({ ...args }) => ({
		props: args,
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} (valueChange)="value = $event" />

			<div>{{value}}</div>
		`,
	}),
};

export const Step: Story<BrnSliderStoryArgs> = {
	args: {
		step: 5,
	},
	render: ({ ...args }) => ({
		props: args,
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} (valueChange)="value = $event" />

			<div>{{value}}</div>
		`,
	}),
};

export const MinStepsBetweenThumbs: Story<BrnSliderStoryArgs> = {
	args: {
		step: 5,
		value: [30, 70],
		minStepsBetweenThumbs: 2,
		showTicks: true,
	},
	render: ({ ...args }) => ({
		props: args,
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} (valueChange)="value = $event" />

			<div>{{value}}</div>
		`,
	}),
};

export const Inverted: Story<BrnSliderStoryArgs> = {
	args: {
		inverted: true,
	},
	render: ({ ...args }) => ({
		props: args,
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} (valueChange)="value = $event" />

			<div>{{value}}</div>
		`,
	}),
};

export const Vertical: Story<BrnSliderStoryArgs> = {
	args: {
		orientation: 'vertical',
	},
	render: ({ ...args }) => ({
		props: args,
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} (valueChange)="value = $event" />

			<div>{{value}}</div>
		`,
	}),
};

export const Ticks: Story<BrnSliderStoryArgs> = {
	args: {
		step: 5,
		showTicks: true,
	},
	render: ({ ...args }) => ({
		props: args,
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} (valueChange)="value = $event" />

			<div>{{value}}</div>
		`,
	}),
};

export const TickLabelInterval: Story<BrnSliderStoryArgs> = {
	args: {
		step: 5,
		showTicks: true,
		tickLabelInterval: 10,
	},
	render: ({ ...args }) => ({
		props: args,
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} (valueChange)="value = $event" />

			<div>{{value}}</div>
		`,
	}),
};

export const DraggableRange: Story<BrnSliderStoryArgs> = {
	args: {
		value: [25, 50],
		step: 5,
		showTicks: true,
		tickLabelInterval: 10,
		draggableRange: true,
	},
	render: ({ ...args }) => ({
		props: args,
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} (valueChange)="value = $event" />

			<div>{{value}}</div>
		`,
	}),
};

export const DraggableRangeOnly: Story<BrnSliderStoryArgs> = {
	args: {
		value: [25, 50, 75],
		step: 5,
		showTicks: true,
		tickLabelInterval: 10,
		draggableRange: true,
		draggableRangeOnly: true,
	},
	render: ({ ...args }) => ({
		props: args,
		template: /* HTML */ `
			<hlm-slider ${argsToTemplate(args)} (valueChange)="value = $event" />

			<div>{{value}}</div>
		`,
	}),
};

export const TemplateDrivenForm: Story<BrnSliderStoryArgs> = {
	render: (args) => ({
		props: { ...args, temperature: signal([10]) },
		template: /* HTML */ `
			<form ngForm>
				<div>
					<pre>{{temperature()}}</pre>
				</div>
				<hlm-slider ${argsToTemplate(args)} [(ngModel)]="temperature" name="temperature" />

				<button hlmBtn class="mt-3" (click)="temperature.set([25])">Change temperature value</button>
			</form>
		`,
	}),
};

export const ReactiveFormControl: Story<BrnSliderStoryArgs> = {
	render: (args) => ({
		props: { ...args, temperatureGroup: new FormGroup({ temperature: new FormControl() }) },
		template: /* HTML */ `
			<div class="mb-3">
				<pre>Form Control Value: {{ temperatureGroup.controls.temperature.valueChanges | async | json }}</pre>
			</div>
			<form [formGroup]="temperatureGroup">
				<hlm-slider ${argsToTemplate(args)} formControlName="temperature" />
			</form>
		`,
	}),
};

export const ReactiveFormControlWithInitialValue: Story<BrnSliderStoryArgs> = {
	render: (args) => ({
		props: { ...args, temperatureGroup: new FormGroup({ temperature: new FormControl([26]) }) },
		template: /* HTML */ `
			<div class="mb-3">
				<pre>Form Control Value: {{ temperatureGroup.controls.temperature.valueChanges | async | json }}</pre>
			</div>
			<form [formGroup]="temperatureGroup">
				<hlm-slider ${argsToTemplate(args)} formControlName="temperature" />
			</form>
		`,
	}),
};

export const Validation: Story<BrnSliderStoryArgs> = {
	render: () => ({
		template: `<slider-validation-tester></slider-validation-tester>`,
	}),
};
