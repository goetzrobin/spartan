import type { Cells } from './brn-overlay-press-table-fixture.test';

export const scrollbarRows: {
	readonly [R in 'down/on-scrollbar' | 'released/on-scrollbar']: Cells;
} = {
	'down/on-scrollbar': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- | cancel-timer(press-end) | ',
		'pointer-up':
			'released(x,within=-,on=scrollbar) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/within':
			'released(x,within=a,on=scrollbar) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/prevented':
			'released(x,within=-,on=scrollbar) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- |  | closes(-)',
		'click/inside': 'idle seen=a ignore=- |  | closes(-)',
		'press-end-elapsed': 'down(x,inside=-,on=scrollbar) seen=a ignore=- |  | ',
		'overlay-registered': 'down(x,inside=-,on=scrollbar) seen=- ignore=- pages=a:p |  | ',
		'overlay-registered/unseen': 'down(x,inside=-,on=scrollbar) seen=a ignore=- pages=c:p |  | ',
		'touch-started': 'down(x,inside=-,on=scrollbar) seen=a ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'down(x,inside=-,on=scrollbar) seen=a ignore=- |  | ',
		'touch-moved': 'down(x,inside=-,on=scrollbar) seen=a ignore=- |  | ',
		'touch-moved/far': 'down(x,inside=-,on=scrollbar) seen=a ignore=- |  | ',
		'touch-moved/two-fingers': 'down(x,inside=-,on=scrollbar) seen=a ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
		'pointer-down/sloppy': 'down(y,inside=-) seen=ab ignore=- | cancel-timer(press-end) | press(b)',
		'pointer-down/other-sloppy': 'idle seen=a ignore=- | cancel-timer(press-end) | press(b)',
		'mouse-down': 'down(x,inside=-,on=scrollbar) seen=a ignore=- |  | ',
		'mouse-down/inside': 'down(x,inside=-,on=scrollbar) seen=a ignore=- |  | ',
		'touch-started/sloppy':
			'down(x,inside=-,on=scrollbar) seen=a ignore=- watched=u(ab,sloppy=b,keeps,short) | start-timer(touch-hold,1000) | ',
		'touch-ended': 'down(x,inside=-,on=scrollbar) seen=a ignore=- |  | ',
		'touch-ended/remaining': 'down(x,inside=-,on=scrollbar) seen=a ignore=- |  | ',
		'touch-hold-elapsed': 'down(x,inside=-,on=scrollbar) seen=a ignore=- |  | ',
		'pointer-down/scrollbar': 'down(y,inside=-,on=scrollbar) seen=ab ignore=- | cancel-timer(press-end) | ',
		'mouse-down/scrollbar': 'down(x,inside=-,on=scrollbar) seen=a ignore=- |  | ',
		'click/from-nothing': 'idle seen=a ignore=- |  | closes(ab)',
	},
	'released/on-scrollbar': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- | cancel-timer(press-end) | ',
		'pointer-up':
			'released(x,within=-,on=scrollbar) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/within':
			'released(x,within=a,on=scrollbar) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/prevented':
			'released(x,within=-,on=scrollbar) seen=a ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- |  | closes(-)',
		'click/inside': 'idle seen=a ignore=- |  | closes(-)',
		'press-end-elapsed': 'idle seen=a ignore=- |  | ',
		'overlay-registered': 'released(x,within=-,on=scrollbar) seen=- ignore=- pages=a:p |  | ',
		'overlay-registered/unseen': 'released(x,within=-,on=scrollbar) seen=a ignore=- pages=c:p |  | ',
		'touch-started': 'released(x,within=-,on=scrollbar) seen=a ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'released(x,within=-,on=scrollbar) seen=a ignore=- |  | ',
		'touch-moved': 'released(x,within=-,on=scrollbar) seen=a ignore=- |  | ',
		'touch-moved/far': 'released(x,within=-,on=scrollbar) seen=a ignore=- |  | ',
		'touch-moved/two-fingers': 'released(x,within=-,on=scrollbar) seen=a ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
		'pointer-down/sloppy': 'down(y,inside=-) seen=ab ignore=- | cancel-timer(press-end) | press(b)',
		'pointer-down/other-sloppy': 'idle seen=a ignore=- | cancel-timer(press-end) | press(b)',
		'mouse-down': 'released(x,within=-,on=scrollbar) seen=a ignore=- |  | ',
		'mouse-down/inside': 'released(x,within=-,on=scrollbar) seen=a ignore=- |  | ',
		'touch-started/sloppy':
			'released(x,within=-,on=scrollbar) seen=a ignore=- watched=u(ab,sloppy=b,keeps,short) | start-timer(touch-hold,1000) | ',
		'touch-ended': 'released(x,within=-,on=scrollbar) seen=a ignore=- |  | ',
		'touch-ended/remaining': 'released(x,within=-,on=scrollbar) seen=a ignore=- |  | ',
		'touch-hold-elapsed': 'released(x,within=-,on=scrollbar) seen=a ignore=- |  | ',
		'pointer-down/scrollbar': 'down(y,inside=-,on=scrollbar) seen=ab ignore=- | cancel-timer(press-end) | ',
		'mouse-down/scrollbar': 'released(x,within=-,on=scrollbar) seen=a ignore=- |  | ',
		'click/from-nothing': 'idle seen=a ignore=- |  | closes(ab)',
	},
};
