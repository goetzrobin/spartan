import type { Cells } from './brn-overlay-press-table-fixture.test';

export const touchingRows: {
	readonly [R in 'canceled' | 'down/touching' | 'released/touching' | 'canceled/touching']: Cells;
} = {
	canceled: {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
		'pointer-up': 'canceled seen=- ignore=- |  | ',
		'pointer-up/within': 'canceled seen=- ignore=- |  | ',
		'pointer-up/prevented': 'canceled seen=- ignore=- |  | ',
		'pointer-cancel': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented': 'canceled seen=- ignore=- | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- ignore=- |  | closes(ab)',
		'click/inside': 'idle seen=- ignore=- |  | closes(-)',
		'press-end-elapsed': 'idle seen=- ignore=- |  | ',
		'overlay-registered': 'canceled seen=- ignore=- pages=a:p |  | ',
		'overlay-registered/unseen': 'canceled seen=- ignore=- pages=c:p |  | ',
		'touch-started': 'canceled seen=- ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'canceled seen=- ignore=- |  | ',
		'touch-moved': 'canceled seen=- ignore=- |  | ',
		'touch-moved/far': 'canceled seen=- ignore=- |  | ',
		'touch-moved/two-fingers': 'canceled seen=- ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
	'down/touching': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- touch=t(a) | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- touch=t(a) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- touch=t(a) | cancel-timer(press-end) | ',
		'pointer-up':
			'released(x,within=-) seen=a ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/within':
			'released(x,within=a) seen=a ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/prevented':
			'released(x,within=-) seen=a ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel': 'canceled seen=- ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- touch=t(a) |  | closes(ab)',
		'click/inside': 'idle seen=a ignore=- touch=t(a) |  | closes(-)',
		'press-end-elapsed': 'down(x,inside=-) seen=a ignore=- touch=t(a) |  | ',
		'overlay-registered': 'down(x,inside=-) seen=- ignore=- pages=a:p touch=t(a) |  | ',
		'overlay-registered/unseen': 'down(x,inside=-) seen=a ignore=- pages=c:p touch=t(a) |  | ',
		'touch-started': 'down(x,inside=-) seen=a ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'down(x,inside=-) seen=a ignore=- |  | ',
		'touch-moved': 'down(x,inside=-) seen=a ignore=- touch=t(a) |  | ',
		'touch-moved/far': 'down(x,inside=-) seen=a ignore=- |  | dragged(t)',
		'touch-moved/two-fingers': 'down(x,inside=-) seen=a ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
	'released/touching': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- touch=t(a) | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- touch=t(a) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=a ignore=- touch=t(a) | cancel-timer(press-end) | ',
		'pointer-up':
			'released(x,within=-) seen=a ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/within':
			'released(x,within=a) seen=a ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-up/prevented':
			'released(x,within=-) seen=a ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel': 'canceled seen=- ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=a ignore=- touch=t(a) |  | closes(ab)',
		'click/inside': 'idle seen=a ignore=- touch=t(a) |  | closes(-)',
		'press-end-elapsed': 'idle seen=a ignore=- touch=t(a) |  | ',
		'overlay-registered': 'released(x,within=-) seen=- ignore=- pages=a:p touch=t(a) |  | ',
		'overlay-registered/unseen': 'released(x,within=-) seen=a ignore=- pages=c:p touch=t(a) |  | ',
		'touch-started': 'released(x,within=-) seen=a ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'released(x,within=-) seen=a ignore=- |  | ',
		'touch-moved': 'released(x,within=-) seen=a ignore=- touch=t(a) |  | ',
		'touch-moved/far': 'released(x,within=-) seen=a ignore=- |  | dragged(t)',
		'touch-moved/two-fingers': 'released(x,within=-) seen=a ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
	'canceled/touching': {
		'pointer-down': 'down(y,inside=-) seen=ab ignore=- touch=t(a) | cancel-timer(press-end) | ',
		'pointer-down/inside': 'down(y,inside=a) seen=ab ignore=- touch=t(a) | cancel-timer(press-end) | ',
		'pointer-down/other': 'idle seen=- ignore=- touch=t(a) | cancel-timer(press-end) | ',
		'pointer-up': 'canceled seen=- ignore=- touch=t(a) |  | ',
		'pointer-up/within': 'canceled seen=- ignore=- touch=t(a) |  | ',
		'pointer-up/prevented': 'canceled seen=- ignore=- touch=t(a) |  | ',
		'pointer-cancel': 'canceled seen=- ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		'pointer-cancel/prevented':
			'canceled seen=- ignore=- touch=t(a) | cancel-timer(press-end), start-timer(press-end,0) | ',
		click: 'idle seen=- ignore=- touch=t(a) |  | closes(ab)',
		'click/inside': 'idle seen=- ignore=- touch=t(a) |  | closes(-)',
		'press-end-elapsed': 'idle seen=- ignore=- touch=t(a) |  | ',
		'overlay-registered': 'canceled seen=- ignore=- pages=a:p touch=t(a) |  | ',
		'overlay-registered/unseen': 'canceled seen=- ignore=- pages=c:p touch=t(a) |  | ',
		'touch-started': 'canceled seen=- ignore=- touch=u(ab) |  | ',
		'touch-started/two-fingers': 'canceled seen=- ignore=- |  | ',
		'touch-moved': 'canceled seen=- ignore=- touch=t(a) |  | ',
		'touch-moved/far': 'canceled seen=- ignore=- |  | dragged(t)',
		'touch-moved/two-fingers': 'canceled seen=- ignore=- |  | ',
		'tree-emptied': 'idle seen=- ignore=- | cancel-timer(press-end) | ',
	},
};
