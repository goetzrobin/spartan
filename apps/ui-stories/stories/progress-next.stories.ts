import { type BrnProgress } from '@spartan-ng/brain/progress-next';
import { HlmLabel } from '@spartan-ng/helm/label-next';
import { HlmMeterImports, HlmProgress, HlmProgressImports } from '@spartan-ng/helm/progress-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnProgress>({
	title: 'Progress Next',
	component: HlmProgress,
	imports: [HlmProgressImports, HlmMeterImports, HlmLabel],
});

/** A value at the start of the range: progressing, with an empty indicator. */
export const LoadingNotStarted: Story<BrnProgress> = {
	notes: {
		try: 'Nothing to operate. Read the bar with a screen reader.',
		expect: 'An empty track. The progress bar is named by the heading and reports 0 of 100.',
	},
	render: () => ({
		template: `
    <h2 hlmLabel [nativeLabel]="false" id='loading'>Loading (not started)</h2>
    <hlm-progress class='mt-2 mb-8 w-80' aria-labelledby='loading' [value]='0'>
      <hlm-progress-track><hlm-progress-indicator /></hlm-progress-track>
    </hlm-progress>
    `,
	}),
};

export const LoadingStarted: Story<BrnProgress> = {
	notes: {
		try: 'Nothing to operate. Read the bar with a screen reader.',
		expect: 'The indicator fills 30% of the track.',
	},
	render: () => ({
		template: `
    <h2 hlmLabel [nativeLabel]="false" id='loading'>Loading (started)</h2>
    <hlm-progress class='mt-2 mb-8 w-80' aria-labelledby='loading' [value]='30'>
      <hlm-progress-track><hlm-progress-indicator /></hlm-progress-track>
    </hlm-progress>
    `,
	}),
};

/** No value: the indicator spans the track and animates. */
export const Indeterminate: Story<BrnProgress> = {
	notes: {
		try: 'Nothing to operate. Read the bar with a screen reader.',
		expect: 'The indicator spans the whole track and slides. No value is reported.',
	},
	render: () => ({
		template: `
    <h2 hlmLabel [nativeLabel]="false" id='indeterminate'>Indeterminate</h2>
    <hlm-progress class='mt-2 mb-8 w-80' aria-labelledby='indeterminate' [value]='null'>
      <hlm-progress-track><hlm-progress-indicator /></hlm-progress-track>
    </hlm-progress>
    `,
	}),
};

export const Complete: Story<BrnProgress> = {
	notes: {
		try: 'Nothing to operate. Read the bar with a screen reader.',
		expect: 'The indicator fills the whole track.',
	},
	render: () => ({
		template: `
    <h2 hlmLabel [nativeLabel]="false" id='complete'>Complete</h2>
    <hlm-progress class='mt-2 mb-8 w-80' aria-labelledby='complete' [value]='100'>
      <hlm-progress-track><hlm-progress-indicator /></hlm-progress-track>
    </hlm-progress>
    `,
	}),
};

/** The label part names the progress bar; the value part shows the formatted value. */
export const WithLabelAndValue: Story<BrnProgress> = {
	notes: {
		try: 'Nothing to operate. Read the bar with a screen reader.',
		expect: 'A label on the left, "56%" on the right, and the track below them filled to 56%.',
	},
	render: () => ({
		template: `
    <hlm-progress id='upload' class='w-80' [value]='56'>
      <hlm-progress-label id='upload-label'>Upload progress</hlm-progress-label>
      <hlm-progress-value id='upload-value' />
      <hlm-progress-track id='upload-track'><hlm-progress-indicator id='upload-indicator' /></hlm-progress-track>
    </hlm-progress>
    `,
	}),
};

/** A custom range, a number format and a value above the range. */
export const CustomRange: Story<BrnProgress> = {
	notes: {
		try: 'Nothing to operate. Read the bar with a screen reader.',
		expect:
			'The first bar is half full and reads "$30.00". The second has a value above its range: it is full, complete, and reads "$40.00".',
	},
	render: () => ({
		props: { format: { style: 'currency', currency: 'USD' } satisfies Intl.NumberFormatOptions },
		template: `
    <hlm-progress id='inside' class='mb-6 w-80' [min]='20' [max]='40' [value]='30' [format]='format' locale='en-US'>
      <hlm-progress-label>Raised</hlm-progress-label>
      <hlm-progress-value id='inside-value' />
      <hlm-progress-track><hlm-progress-indicator id='inside-indicator' /></hlm-progress-track>
    </hlm-progress>
    <hlm-progress id='above' class='w-80' [min]='20' [max]='40' [value]='50' [format]='format' locale='en-US'>
      <hlm-progress-label>Raised, above the goal</hlm-progress-label>
      <hlm-progress-value id='above-value' />
      <hlm-progress-track><hlm-progress-indicator id='above-indicator' /></hlm-progress-track>
    </hlm-progress>
    `,
	}),
};

/** A meter: a value within a known range, such as storage used. */
export const Meter: Story<BrnProgress> = {
	notes: {
		try: 'Nothing to operate. Read the bar with a screen reader.',
		expect: 'A labelled meter that reads "24%" with the track filled to 24%.',
	},
	render: () => ({
		template: `
    <hlm-meter id='storage' class='w-80' [value]='24'>
      <hlm-meter-label id='storage-label'>Storage used</hlm-meter-label>
      <hlm-meter-value id='storage-value' />
      <hlm-meter-track id='storage-track'><hlm-meter-indicator id='storage-indicator' /></hlm-meter-track>
    </hlm-meter>
    `,
	}),
};
