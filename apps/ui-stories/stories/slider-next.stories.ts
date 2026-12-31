import { type BrnSliderRoot } from '@spartan-ng/brain/slider-next';
import { HlmLabel } from '@spartan-ng/helm/label-next';
import { HlmSlider, HlmSliderImports } from '@spartan-ng/helm/slider-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnSliderRoot>({
	title: 'Slider Next',
	component: HlmSlider,
	imports: [HlmSliderImports, HlmLabel],
});

/** One thumb, labelled by a heading. */
export const Default: Story<BrnSliderRoot> = {
	notes: {
		try: 'Press the track, drag the thumb, or Tab to it and use the arrow keys, Page Up, Page Down, Home and End.',
		expect: 'The thumb follows the pointer and the keys, in steps of 1, between 0 and 100.',
	},
	render: () => ({
		template: `
    <h2 hlmLabel [nativeLabel]="false" id='volume'>Volume</h2>
    <hlm-slider class='mt-4 w-80' aria-labelledby='volume' [defaultValue]='50' />
    `,
	}),
};

/** Two thumbs; the indicator fills the range between them. */
export const Range: Story<BrnSliderRoot> = {
	notes: {
		try: 'Drag either thumb, or Tab between them and use the arrow keys.',
		expect: 'Each thumb announces its value as the start or the end of the range. A thumb pushes the other one.',
	},
	render: () => ({
		template: `
    <h2 hlmLabel [nativeLabel]="false" id='price'>Price range</h2>
    <hlm-slider class='mt-4 w-80' aria-labelledby='price' [defaultValue]='[25, 75]' [step]='5' />
    `,
	}),
};

/** A vertical slider. */
export const Vertical: Story<BrnSliderRoot> = {
	notes: {
		try: 'Drag the thumb up and down, or use the up and down arrow keys.',
		expect: 'Up raises the value; the indicator fills from the bottom.',
	},
	render: () => ({
		template: `
    <h2 hlmLabel [nativeLabel]="false" id='level'>Level</h2>
    <div class='mt-4 h-48'>
      <hlm-slider aria-labelledby='level' orientation='vertical' [defaultValue]='30' />
    </div>
    `,
	}),
};

/** A disabled slider. */
export const Disabled: Story<BrnSliderRoot> = {
	notes: {
		try: 'Try to press, drag or Tab to the slider.',
		expect: 'Nothing moves and the thumb cannot be focused.',
	},
	render: () => ({
		template: `
    <h2 hlmLabel [nativeLabel]="false" id='disabled'>Disabled</h2>
    <hlm-slider class='mt-4 w-80' aria-labelledby='disabled' disabled [defaultValue]='40' />
    `,
	}),
};
