import type { Cells } from './brn-overlay-press-table-fixture.test';

export const tappingRows: {
	readonly [
		R in
			'down/watched' | 'down/lifted' | 'released/watched' | 'released/lifted' | 'canceled/watched' | 'canceled/lifted'
	]: Cells;
} = {
	'down/watched': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'pointer-down/inside':
			'down(y,inside=a) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'pointer-up':
			'released(x,within=-) seen=a ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/within':
			'released(x,within=a) seen=a ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/prevented':
			'released(x,within=-) seen=a ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | closes(ab)',
		'click/inside': 'idle seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | closes(-)',
		'press-end-elapsed': 'down(x,inside=-) seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'overlay-registered': 'down(x,inside=-) seen=- ignore=- pages=a:p watched=t(-,sloppy=-,keeps,short) |  | ',
		'overlay-registered/unseen': 'down(x,inside=-) seen=a ignore=- pages=c:p watched=t(a,sloppy=a,keeps,short) |  | ',
		'touch-started': 'down(x,inside=-) seen=a ignore=- touch=u(ab) | cancel-timer(touch-hold) | ',
		'touch-started/two-fingers': 'down(x,inside=-) seen=a ignore=- | cancel-timer(touch-hold) | ',
		'touch-moved': 'down(x,inside=-) seen=a ignore=- watched=t(a,sloppy=a,closes,short) |  | ',
		'touch-moved/far': 'down(x,inside=-) seen=a ignore=- | cancel-timer(touch-hold) | dragged(t)',
		'touch-moved/two-fingers': 'down(x,inside=-) seen=a ignore=- | cancel-timer(touch-hold) | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end), cancel-timer(touch-hold) | ',
		'pointer-down/sloppy':
			'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | press(b)',
		'pointer-down/other-sloppy':
			'idle seen=a ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | press(b)',
		'mouse-down': 'down(x,inside=-) seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | tap(a)',
		'mouse-down/inside': 'down(x,inside=-) seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'touch-started/sloppy':
			'down(x,inside=-) seen=a ignore=- watched=u(ab,sloppy=b,keeps,short) | cancel-timer(touch-hold), start-timer(touch-hold,1000) | ',
		'touch-ended': 'down(x,inside=-) seen=a ignore=- lifted(a) | cancel-timer(touch-hold) | ',
		'touch-ended/remaining': 'down(x,inside=-) seen=a ignore=- | cancel-timer(touch-hold) | ',
		'touch-hold-elapsed': 'down(x,inside=-) seen=a ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'pointer-down/scrollbar':
			'down(y,inside=-,on=scrollbar) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'mouse-down/scrollbar': 'down(x,inside=-) seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'click/from-nothing': 'idle seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | closes(ab)',
	},
	'down/lifted': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- lifted(a) | cancel-timer(press-end) | ',
		'pointer-up':
			'released(x,within=-) seen=a ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/within':
			'released(x,within=a) seen=a ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/prevented':
			'released(x,within=-) seen=a ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel': 'canceled seen=- ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- lifted(a) |  | closes(ab)',
		'click/inside': 'idle seen=a ignore=- lifted(a) |  | closes(-)',
		'press-end-elapsed': 'down(x,inside=-) seen=a ignore=- lifted(a) |  | ',
		'overlay-registered': 'down(x,inside=-) seen=- ignore=- pages=a:p lifted(-) |  | ',
		'overlay-registered/unseen': 'down(x,inside=-) seen=a ignore=- pages=c:p lifted(a) |  | ',
		'touch-started': 'down(x,inside=-) seen=a ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'down(x,inside=-) seen=a ignore=- |  | ',
		'touch-moved': 'down(x,inside=-) seen=a ignore=- lifted(a) |  | ',
		'touch-moved/far': 'down(x,inside=-) seen=a ignore=- lifted(a) |  | ',
		'touch-moved/two-fingers': 'down(x,inside=-) seen=a ignore=- lifted(a) |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
		'pointer-down/sloppy': 'down(y,inside=-) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | press(b)',
		'pointer-down/other-sloppy': 'idle seen=a ignore=- lifted(a) | cancel-timer(press-end) | press(b)',
		'mouse-down': 'down(x,inside=-) seen=a ignore=- |  | tap(a)',
		'mouse-down/inside': 'down(x,inside=-) seen=a ignore=- |  | ',
		'touch-started/sloppy':
			'down(x,inside=-) seen=a ignore=- watched=u(ab,sloppy=b,keeps,short) | start-timer(touch-hold,1000) | ',
		'touch-ended': 'down(x,inside=-) seen=a ignore=- lifted(a) |  | ',
		'touch-ended/remaining': 'down(x,inside=-) seen=a ignore=- lifted(a) |  | ',
		'touch-hold-elapsed': 'down(x,inside=-) seen=a ignore=- lifted(a) |  | ',
		'pointer-down/scrollbar': 'down(y,inside=-,on=scrollbar) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | ',
		'mouse-down/scrollbar': 'down(x,inside=-) seen=a ignore=- |  | ',
		'click/from-nothing': 'idle seen=a ignore=- lifted(a) |  | closes(ab)',
	},
	'released/watched': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'pointer-down/inside':
			'down(y,inside=a) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'pointer-up':
			'released(x,within=-) seen=a ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/within':
			'released(x,within=a) seen=a ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/prevented':
			'released(x,within=-) seen=a ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | closes(ab)',
		'click/inside': 'idle seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | closes(-)',
		'press-end-elapsed': 'idle seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'overlay-registered': 'released(x,within=-) seen=- ignore=- pages=a:p watched=t(-,sloppy=-,keeps,short) |  | ',
		'overlay-registered/unseen':
			'released(x,within=-) seen=a ignore=- pages=c:p watched=t(a,sloppy=a,keeps,short) |  | ',
		'touch-started': 'released(x,within=-) seen=a ignore=- touch=u(ab) | cancel-timer(touch-hold) | ',
		'touch-started/two-fingers': 'released(x,within=-) seen=a ignore=- | cancel-timer(touch-hold) | ',
		'touch-moved': 'released(x,within=-) seen=a ignore=- watched=t(a,sloppy=a,closes,short) |  | ',
		'touch-moved/far': 'released(x,within=-) seen=a ignore=- | cancel-timer(touch-hold) | dragged(t)',
		'touch-moved/two-fingers': 'released(x,within=-) seen=a ignore=- | cancel-timer(touch-hold) | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end), cancel-timer(touch-hold) | ',
		'pointer-down/sloppy':
			'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | press(b)',
		'pointer-down/other-sloppy':
			'idle seen=a ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | press(b)',
		'mouse-down': 'released(x,within=-) seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | tap(a)',
		'mouse-down/inside': 'released(x,within=-) seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'touch-started/sloppy':
			'released(x,within=-) seen=a ignore=- watched=u(ab,sloppy=b,keeps,short) | cancel-timer(touch-hold), start-timer(touch-hold,1000) | ',
		'touch-ended': 'released(x,within=-) seen=a ignore=- lifted(a) | cancel-timer(touch-hold) | ',
		'touch-ended/remaining': 'released(x,within=-) seen=a ignore=- | cancel-timer(touch-hold) | ',
		'touch-hold-elapsed': 'released(x,within=-) seen=a ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'pointer-down/scrollbar':
			'down(y,inside=-,on=scrollbar) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'mouse-down/scrollbar': 'released(x,within=-) seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'click/from-nothing': 'idle seen=a ignore=- watched=t(a,sloppy=a,keeps,short) |  | closes(ab)',
	},
	'released/lifted': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- lifted(a) | cancel-timer(press-end) | ',
		'pointer-up':
			'released(x,within=-) seen=a ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/within':
			'released(x,within=a) seen=a ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/prevented':
			'released(x,within=-) seen=a ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel': 'canceled seen=- ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- lifted(a) |  | closes(ab)',
		'click/inside': 'idle seen=a ignore=- lifted(a) |  | closes(-)',
		'press-end-elapsed': 'idle seen=a ignore=- lifted(a) |  | ',
		'overlay-registered': 'released(x,within=-) seen=- ignore=- pages=a:p lifted(-) |  | ',
		'overlay-registered/unseen': 'released(x,within=-) seen=a ignore=- pages=c:p lifted(a) |  | ',
		'touch-started': 'released(x,within=-) seen=a ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'released(x,within=-) seen=a ignore=- |  | ',
		'touch-moved': 'released(x,within=-) seen=a ignore=- lifted(a) |  | ',
		'touch-moved/far': 'released(x,within=-) seen=a ignore=- lifted(a) |  | ',
		'touch-moved/two-fingers': 'released(x,within=-) seen=a ignore=- lifted(a) |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
		'pointer-down/sloppy': 'down(y,inside=-) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | press(b)',
		'pointer-down/other-sloppy': 'idle seen=a ignore=- lifted(a) | cancel-timer(press-end) | press(b)',
		'mouse-down': 'released(x,within=-) seen=a ignore=- |  | tap(a)',
		'mouse-down/inside': 'released(x,within=-) seen=a ignore=- |  | ',
		'touch-started/sloppy':
			'released(x,within=-) seen=a ignore=- watched=u(ab,sloppy=b,keeps,short) | start-timer(touch-hold,1000) | ',
		'touch-ended': 'released(x,within=-) seen=a ignore=- lifted(a) |  | ',
		'touch-ended/remaining': 'released(x,within=-) seen=a ignore=- lifted(a) |  | ',
		'touch-hold-elapsed': 'released(x,within=-) seen=a ignore=- lifted(a) |  | ',
		'pointer-down/scrollbar': 'down(y,inside=-,on=scrollbar) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | ',
		'mouse-down/scrollbar': 'released(x,within=-) seen=a ignore=- |  | ',
		'click/from-nothing': 'idle seen=a ignore=- lifted(a) |  | closes(ab)',
	},
	'canceled/watched': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'pointer-down/inside':
			'down(y,inside=a) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'pointer-up': 'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'pointer-up/within': 'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'pointer-up/prevented': 'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'pointer-cancel':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | closes(ab)',
		'click/inside': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | closes(-)',
		'press-end-elapsed': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'overlay-registered': 'canceled seen=- ignore=- pages=a:p watched=t(-,sloppy=-,keeps,short) |  | ',
		'overlay-registered/unseen': 'canceled seen=- ignore=- pages=c:p watched=t(a,sloppy=a,keeps,short) |  | ',
		'touch-started': 'canceled seen=- ignore=- touch=u(ab) | cancel-timer(touch-hold) | ',
		'touch-started/two-fingers': 'canceled seen=- ignore=- | cancel-timer(touch-hold) | ',
		'touch-moved': 'canceled seen=- ignore=- watched=t(a,sloppy=a,closes,short) |  | ',
		'touch-moved/far': 'canceled seen=- ignore=- | cancel-timer(touch-hold) | dragged(t)',
		'touch-moved/two-fingers': 'canceled seen=- ignore=- | cancel-timer(touch-hold) | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end), cancel-timer(touch-hold) | ',
		'pointer-down/sloppy':
			'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | press(b)',
		'pointer-down/other-sloppy':
			'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | press(b)',
		'mouse-down': 'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | tap(a)',
		'mouse-down/inside': 'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'touch-started/sloppy':
			'canceled seen=- ignore=- watched=u(ab,sloppy=b,keeps,short) | cancel-timer(touch-hold), start-timer(touch-hold,1000) | ',
		'touch-ended': 'canceled seen=- ignore=- lifted(a) | cancel-timer(touch-hold) | ',
		'touch-ended/remaining': 'canceled seen=- ignore=- | cancel-timer(touch-hold) | ',
		'touch-hold-elapsed': 'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'pointer-down/scrollbar':
			'down(y,inside=-,on=scrollbar) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'mouse-down/scrollbar': 'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'click/from-nothing': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | closes(ab)',
	},
	'canceled/lifted': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- ignore=- lifted(a) | cancel-timer(press-end) | ',
		'pointer-up': 'canceled seen=- ignore=- lifted(a) |  | ',
		'pointer-up/within': 'canceled seen=- ignore=- lifted(a) |  | ',
		'pointer-up/prevented': 'canceled seen=- ignore=- lifted(a) |  | ',
		'pointer-cancel': 'canceled seen=- ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- ignore=- lifted(a) |  | closes(ab)',
		'click/inside': 'idle seen=- ignore=- lifted(a) |  | closes(-)',
		'press-end-elapsed': 'idle seen=- ignore=- lifted(a) |  | ',
		'overlay-registered': 'canceled seen=- ignore=- pages=a:p lifted(-) |  | ',
		'overlay-registered/unseen': 'canceled seen=- ignore=- pages=c:p lifted(a) |  | ',
		'touch-started': 'canceled seen=- ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'canceled seen=- ignore=- |  | ',
		'touch-moved': 'canceled seen=- ignore=- lifted(a) |  | ',
		'touch-moved/far': 'canceled seen=- ignore=- lifted(a) |  | ',
		'touch-moved/two-fingers': 'canceled seen=- ignore=- lifted(a) |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
		'pointer-down/sloppy': 'down(y,inside=-) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | press(b)',
		'pointer-down/other-sloppy': 'idle seen=- ignore=- lifted(a) | cancel-timer(press-end) | press(b)',
		'mouse-down': 'canceled seen=- ignore=- |  | tap(a)',
		'mouse-down/inside': 'canceled seen=- ignore=- |  | ',
		'touch-started/sloppy':
			'canceled seen=- ignore=- watched=u(ab,sloppy=b,keeps,short) | start-timer(touch-hold,1000) | ',
		'touch-ended': 'canceled seen=- ignore=- lifted(a) |  | ',
		'touch-ended/remaining': 'canceled seen=- ignore=- lifted(a) |  | ',
		'touch-hold-elapsed': 'canceled seen=- ignore=- lifted(a) |  | ',
		'pointer-down/scrollbar': 'down(y,inside=-,on=scrollbar) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | ',
		'mouse-down/scrollbar': 'canceled seen=- ignore=- |  | ',
		'click/from-nothing': 'idle seen=- ignore=- lifted(a) |  | closes(ab)',
	},
};
