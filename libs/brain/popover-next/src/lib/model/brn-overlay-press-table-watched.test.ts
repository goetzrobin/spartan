import type { Cells } from './brn-overlay-press-table-fixture.test';

export const watchedRows: {
	readonly [
		R in
			| 'idle/watched'
			| 'idle/watched-lift-closes'
			| 'idle/watched-long'
			| 'idle/lifted'
			| 'idle/watched-long-lift-closes'
	]: Cells;
} = {
	'idle/watched': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'pointer-down/inside':
			'down(y,inside=a) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'pointer-up': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'pointer-up/within': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'pointer-up/prevented': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'pointer-cancel':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | closes(ab)',
		'click/inside': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | closes(-)',
		'press-end-elapsed': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'overlay-registered': 'idle seen=- ignore=- pages=a:p watched=t(-,sloppy=-,keeps,short) |  | ',
		'overlay-registered/unseen': 'idle seen=- ignore=- pages=c:p watched=t(a,sloppy=a,keeps,short) |  | ',
		'touch-started': 'idle seen=- ignore=- touch=u(ab) | cancel-timer(touch-hold) | ',
		'touch-started/two-fingers': 'idle seen=- ignore=- | cancel-timer(touch-hold) | ',
		'touch-moved': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) |  | ',
		'touch-moved/far': 'idle seen=- ignore=- | cancel-timer(touch-hold) | dragged(t)',
		'touch-moved/two-fingers': 'idle seen=- ignore=- | cancel-timer(touch-hold) | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end), cancel-timer(touch-hold) | ',
		'pointer-down/sloppy':
			'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | press(b)',
		'pointer-down/other-sloppy':
			'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | press(b)',
		'mouse-down': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | tap(a)',
		'mouse-down/inside': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'touch-started/sloppy':
			'idle seen=- ignore=- watched=u(ab,sloppy=b,keeps,short) | cancel-timer(touch-hold), start-timer(touch-hold,1000) | ',
		'touch-ended': 'idle seen=- ignore=- lifted(a) | cancel-timer(touch-hold) | ',
		'touch-ended/remaining': 'idle seen=- ignore=- | cancel-timer(touch-hold) | ',
		'touch-hold-elapsed': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'pointer-down/scrollbar':
			'down(y,inside=-,on=scrollbar) seen=ab ignore=- watched=t(a,sloppy=a,keeps,short) | cancel-timer(press-end) | ',
		'mouse-down/scrollbar': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | ',
		'click/from-nothing': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,short) |  | closes(ab)',
	},
	'idle/watched-lift-closes': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,closes,short) | cancel-timer(press-end) | ',
		'pointer-down/inside':
			'down(y,inside=a) seen=ab ignore=- watched=t(a,sloppy=a,closes,short) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) | cancel-timer(press-end) | ',
		'pointer-up': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) |  | ',
		'pointer-up/within': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) |  | ',
		'pointer-up/prevented': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) |  | ',
		'pointer-cancel':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,closes,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,closes,short) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) |  | closes(ab)',
		'click/inside': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) |  | closes(-)',
		'press-end-elapsed': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) |  | ',
		'overlay-registered': 'idle seen=- ignore=- pages=a:p watched=t(-,sloppy=-,closes,short) |  | ',
		'overlay-registered/unseen': 'idle seen=- ignore=- pages=c:p watched=t(a,sloppy=a,closes,short) |  | ',
		'touch-started': 'idle seen=- ignore=- touch=u(ab) | cancel-timer(touch-hold) | ',
		'touch-started/two-fingers': 'idle seen=- ignore=- | cancel-timer(touch-hold) | ',
		'touch-moved': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) |  | ',
		'touch-moved/far': 'idle seen=- ignore=- | cancel-timer(touch-hold) | dragged(t)',
		'touch-moved/two-fingers': 'idle seen=- ignore=- | cancel-timer(touch-hold) | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end), cancel-timer(touch-hold) | ',
		'pointer-down/sloppy':
			'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,closes,short) | cancel-timer(press-end) | press(b)',
		'pointer-down/other-sloppy':
			'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) | cancel-timer(press-end) | press(b)',
		'mouse-down': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) |  | tap(a)',
		'mouse-down/inside': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) |  | ',
		'touch-started/sloppy':
			'idle seen=- ignore=- watched=u(ab,sloppy=b,keeps,short) | cancel-timer(touch-hold), start-timer(touch-hold,1000) | ',
		'touch-ended': 'idle seen=- ignore=- | cancel-timer(touch-hold) | lifted(t)',
		'touch-ended/remaining': 'idle seen=- ignore=- | cancel-timer(touch-hold) | ',
		'touch-hold-elapsed': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'pointer-down/scrollbar':
			'down(y,inside=-,on=scrollbar) seen=ab ignore=- watched=t(a,sloppy=a,closes,short) | cancel-timer(press-end) | ',
		'mouse-down/scrollbar': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) |  | ',
		'click/from-nothing': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,short) |  | closes(ab)',
	},
	'idle/watched-long': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,keeps,long) | cancel-timer(press-end) | ',
		'pointer-down/inside':
			'down(y,inside=a) seen=ab ignore=- watched=t(a,sloppy=a,keeps,long) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) | cancel-timer(press-end) | ',
		'pointer-up': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'pointer-up/within': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'pointer-up/prevented': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'pointer-cancel':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,long) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,keeps,long) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | closes(ab)',
		'click/inside': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | closes(-)',
		'press-end-elapsed': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'overlay-registered': 'idle seen=- ignore=- pages=a:p watched=t(-,sloppy=-,keeps,long) |  | ',
		'overlay-registered/unseen': 'idle seen=- ignore=- pages=c:p watched=t(a,sloppy=a,keeps,long) |  | ',
		'touch-started': 'idle seen=- ignore=- touch=u(ab) | cancel-timer(touch-hold) | ',
		'touch-started/two-fingers': 'idle seen=- ignore=- | cancel-timer(touch-hold) | ',
		'touch-moved': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) |  | ',
		'touch-moved/far': 'idle seen=- ignore=- | cancel-timer(touch-hold) | dragged(t)',
		'touch-moved/two-fingers': 'idle seen=- ignore=- | cancel-timer(touch-hold) | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end), cancel-timer(touch-hold) | ',
		'pointer-down/sloppy':
			'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,keeps,long) | cancel-timer(press-end) | press(b)',
		'pointer-down/other-sloppy':
			'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) | cancel-timer(press-end) | press(b)',
		'mouse-down': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'mouse-down/inside': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'touch-started/sloppy':
			'idle seen=- ignore=- watched=u(ab,sloppy=b,keeps,short) | cancel-timer(touch-hold), start-timer(touch-hold,1000) | ',
		'touch-ended': 'idle seen=- ignore=- lifted(a) | cancel-timer(touch-hold) | ',
		'touch-ended/remaining': 'idle seen=- ignore=- | cancel-timer(touch-hold) | ',
		'touch-hold-elapsed': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'pointer-down/scrollbar':
			'down(y,inside=-,on=scrollbar) seen=ab ignore=- watched=t(a,sloppy=a,keeps,long) | cancel-timer(press-end) | ',
		'mouse-down/scrollbar': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'click/from-nothing': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | closes(ab)',
	},
	'idle/lifted': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- ignore=- lifted(a) | cancel-timer(press-end) | ',
		'pointer-up': 'idle seen=- ignore=- lifted(a) |  | ',
		'pointer-up/within': 'idle seen=- ignore=- lifted(a) |  | ',
		'pointer-up/prevented': 'idle seen=- ignore=- lifted(a) |  | ',
		'pointer-cancel': 'canceled seen=- ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- lifted(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- ignore=- lifted(a) |  | closes(ab)',
		'click/inside': 'idle seen=- ignore=- lifted(a) |  | closes(-)',
		'press-end-elapsed': 'idle seen=- ignore=- lifted(a) |  | ',
		'overlay-registered': 'idle seen=- ignore=- pages=a:p lifted(-) |  | ',
		'overlay-registered/unseen': 'idle seen=- ignore=- pages=c:p lifted(a) |  | ',
		'touch-started': 'idle seen=- ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'idle seen=- ignore=- |  | ',
		'touch-moved': 'idle seen=- ignore=- lifted(a) |  | ',
		'touch-moved/far': 'idle seen=- ignore=- lifted(a) |  | ',
		'touch-moved/two-fingers': 'idle seen=- ignore=- lifted(a) |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
		'pointer-down/sloppy': 'down(y,inside=-) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | press(b)',
		'pointer-down/other-sloppy': 'idle seen=- ignore=- lifted(a) | cancel-timer(press-end) | press(b)',
		'mouse-down': 'idle seen=- ignore=- |  | tap(a)',
		'mouse-down/inside': 'idle seen=- ignore=- |  | ',
		'touch-started/sloppy': 'idle seen=- ignore=- watched=u(ab,sloppy=b,keeps,short) | start-timer(touch-hold,1000) | ',
		'touch-ended': 'idle seen=- ignore=- lifted(a) |  | ',
		'touch-ended/remaining': 'idle seen=- ignore=- lifted(a) |  | ',
		'touch-hold-elapsed': 'idle seen=- ignore=- lifted(a) |  | ',
		'pointer-down/scrollbar': 'down(y,inside=-,on=scrollbar) seen=ab ignore=- lifted(a) | cancel-timer(press-end) | ',
		'mouse-down/scrollbar': 'idle seen=- ignore=- |  | ',
		'click/from-nothing': 'idle seen=- ignore=- lifted(a) |  | closes(ab)',
	},
	'idle/watched-long-lift-closes': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,closes,long) | cancel-timer(press-end) | ',
		'pointer-down/inside':
			'down(y,inside=a) seen=ab ignore=- watched=t(a,sloppy=a,closes,long) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) | cancel-timer(press-end) | ',
		'pointer-up': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) |  | ',
		'pointer-up/within': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) |  | ',
		'pointer-up/prevented': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) |  | ',
		'pointer-cancel':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,closes,long) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- watched=t(a,sloppy=a,closes,long) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) |  | closes(ab)',
		'click/inside': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) |  | closes(-)',
		'press-end-elapsed': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) |  | ',
		'overlay-registered': 'idle seen=- ignore=- pages=a:p watched=t(-,sloppy=-,closes,long) |  | ',
		'overlay-registered/unseen': 'idle seen=- ignore=- pages=c:p watched=t(a,sloppy=a,closes,long) |  | ',
		'touch-started': 'idle seen=- ignore=- touch=u(ab) | cancel-timer(touch-hold) | ',
		'touch-started/two-fingers': 'idle seen=- ignore=- | cancel-timer(touch-hold) | ',
		'touch-moved': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) |  | ',
		'touch-moved/far': 'idle seen=- ignore=- | cancel-timer(touch-hold) | dragged(t)',
		'touch-moved/two-fingers': 'idle seen=- ignore=- | cancel-timer(touch-hold) | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end), cancel-timer(touch-hold) | ',
		'pointer-down/sloppy':
			'down(y,inside=-) seen=ab ignore=- watched=t(a,sloppy=a,closes,long) | cancel-timer(press-end) | press(b)',
		'pointer-down/other-sloppy':
			'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) | cancel-timer(press-end) | press(b)',
		'mouse-down': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) |  | ',
		'mouse-down/inside': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) |  | ',
		'touch-started/sloppy':
			'idle seen=- ignore=- watched=u(ab,sloppy=b,keeps,short) | cancel-timer(touch-hold), start-timer(touch-hold,1000) | ',
		'touch-ended': 'idle seen=- ignore=- | cancel-timer(touch-hold) | lifted(t)',
		'touch-ended/remaining': 'idle seen=- ignore=- | cancel-timer(touch-hold) | ',
		'touch-hold-elapsed': 'idle seen=- ignore=- watched=t(a,sloppy=a,keeps,long) |  | ',
		'pointer-down/scrollbar':
			'down(y,inside=-,on=scrollbar) seen=ab ignore=- watched=t(a,sloppy=a,closes,long) | cancel-timer(press-end) | ',
		'mouse-down/scrollbar': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) |  | ',
		'click/from-nothing': 'idle seen=- ignore=- watched=t(a,sloppy=a,closes,long) |  | closes(ab)',
	},
};
