import { BrnCompositeImports, type BrnCompositeRoot } from '@spartan-ng/brain/composite-next';
import { defineStories, type Story } from '../src/story';

const ITEM =
	'rounded-md border px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 aria-disabled:opacity-50';

export default defineStories<BrnCompositeRoot>({
	title: 'Composite Next',
	imports: [BrnCompositeImports],
});

/** A toolbar: one tab stop, the arrow keys move between the items. */
export const Default: Story<BrnCompositeRoot> = {
	notes: {
		try: 'Tab into the toolbar, press ArrowRight a few times, Home and End, then Tab out and Shift+Tab back.',
		expect:
			'Only one item is a tab stop. The arrows move focus and wrap, skipping Paste (disabled) but stopping on Redo (disabled, focusable). Coming back lands on the item that was left.',
	},
	render: () => ({
		template: `
    <div class='flex flex-col items-start gap-4 p-4'>
      <button type='button' id='before' class='${ITEM}'>Before</button>
      <div brnCompositeRoot id='toolbar' role='toolbar' aria-label='Editing' orientation='horizontal' enableHomeAndEndKeys class='flex gap-1 rounded-lg border p-1'>
        <button brnCompositeItem type='button' id='cut' class='${ITEM}'>Cut</button>
        <button brnCompositeItem type='button' id='copy' class='${ITEM}'>Copy</button>
        <button brnCompositeItem type='button' id='paste' class='${ITEM}' [disabled]='true' [attr.disabled]='""'>Paste</button>
        <div role='group' aria-label='History' class='flex gap-1'>
          <button brnCompositeItem type='button' id='undo' class='${ITEM}'>Undo</button>
          <button brnCompositeItem type='button' id='redo' class='${ITEM}' [disabled]='true' focusableWhenDisabled aria-disabled='true'>Redo</button>
        </div>
        <a brnCompositeItem id='help' href='#help' class='${ITEM}'>Help</a>
      </div>
      <button type='button' id='after' class='${ITEM}'>After</button>
    </div>
    `,
	}),
};

/** A vertical list that does not wrap. */
export const Vertical: Story<BrnCompositeRoot> = {
	notes: {
		try: 'Focus the first item and press ArrowDown until the end, then ArrowRight.',
		expect: 'ArrowDown and ArrowUp move focus and stop at the ends. ArrowLeft and ArrowRight do nothing.',
	},
	render: () => ({
		template: `
    <div brnCompositeRoot id='list' role='group' aria-label='Views' orientation='vertical' [loopFocus]='false' class='flex w-40 flex-col gap-1 p-4'>
      <button brnCompositeItem type='button' id='inbox' class='${ITEM}'>Inbox</button>
      <button brnCompositeItem type='button' id='drafts' class='${ITEM}'>Drafts</button>
      <button brnCompositeItem type='button' id='sent' class='${ITEM}' active>Sent</button>
    </div>
    `,
	}),
};

/** A horizontal list in a right-to-left page. */
export const RightToLeft: Story<BrnCompositeRoot> = {
	notes: {
		try: 'Focus the first item and press ArrowLeft, then ArrowRight.',
		expect: 'ArrowLeft moves to the next item and ArrowRight to the previous one.',
	},
	render: () => ({
		template: `
    <div dir='rtl' class='p-4'>
      <div brnCompositeRoot id='rtl' role='toolbar' aria-label='Alignment' orientation='horizontal' class='flex gap-1'>
        <button brnCompositeItem type='button' id='start' class='${ITEM}'>Start</button>
        <button brnCompositeItem type='button' id='center' class='${ITEM}'>Center</button>
        <button brnCompositeItem type='button' id='end' class='${ITEM}'>End</button>
      </div>
    </div>
    `,
	}),
};

/** A grid of three columns with one disabled cell. */
export const Grid: Story<BrnCompositeRoot> = {
	notes: {
		try: 'Focus 1 and press ArrowDown, ArrowRight, ArrowDown, then ArrowLeft twice.',
		expect:
			'Focus moves by row and column. Cell 5 is disabled and is skipped. At the end of a row the arrows wrap inside the row.',
	},
	render: () => ({
		template: `
    <div brnCompositeRoot id='grid' role='group' aria-label='Numbers' cols='3' [disabledIndices]='[4]' enableHomeAndEndKeys class='grid w-48 grid-cols-3 gap-1 p-4'>
      <button brnCompositeItem type='button' id='cell-1' class='${ITEM}'>1</button>
      <button brnCompositeItem type='button' id='cell-2' class='${ITEM}'>2</button>
      <button brnCompositeItem type='button' id='cell-3' class='${ITEM}'>3</button>
      <button brnCompositeItem type='button' id='cell-4' class='${ITEM}'>4</button>
      <button brnCompositeItem type='button' id='cell-5' class='${ITEM}' aria-disabled='true'>5</button>
      <button brnCompositeItem type='button' id='cell-6' class='${ITEM}'>6</button>
      <button brnCompositeItem type='button' id='cell-7' class='${ITEM}'>7</button>
      <button brnCompositeItem type='button' id='cell-8' class='${ITEM}'>8</button>
      <button brnCompositeItem type='button' id='cell-9' class='${ITEM}'>9</button>
    </div>
    `,
	}),
};
