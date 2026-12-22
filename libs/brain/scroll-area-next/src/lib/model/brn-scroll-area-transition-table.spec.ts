import { brnPx } from '@spartan-ng/brain/core';
import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	brnScrollAreaAnyScrolling,
	brnScrollAreaCornerRendered,
	brnScrollAreaFocusable,
	brnScrollAreaHovering,
	brnScrollAreaScrollbarRendered,
} from './brn-scroll-area-derived';
import { brnScrollAreaNormalizedOffset } from './brn-scroll-area-geometry';
import { brnInitialScrollAreaState } from './brn-scroll-area-model';
import { nextBrnScrollAreaState } from './brn-scroll-area-steps';
import {
	CAPTURE_MARKERS,
	type ColumnName,
	columns,
	context,
	CORNER_MARKERS,
	measurement,
	outcomeOf,
	OVERFLOW_MARKERS,
	OVERSCROLL_MARKER,
	PLACEMENT_MARKERS,
	pointer,
	rendered,
	type Row,
	rowOf,
	run,
	SOURCE_MARKERS,
	starts,
	type TestEvent,
	type TestState,
	viewport,
} from './brn-scroll-area-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	'idle-overflow-placed': {
		'part-attached/viewport':
			'idle-overflow-placed | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-attached/corner':
			'idle-overflow-placed | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'idle-overflow-placed | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'idle-overflow-placed | {} | []',
		'scrollbar-attached': 'idle-overflow-placed | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'idle-overflow-placed | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'idle-overflow-placed | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'idle-overflow-placed | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'idle-overflow-placed | {} | []',
		'scrollbar-detached':
			'idle-overflow-placed | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'idle-overflow-placed | {} | []',
		'thumb-attached':
			'idle-overflow-placed | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'idle-overflow-placed | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}}} | []',
		'thumb-detached/unknown': 'idle-overflow-placed | {} | []',
		measured:
			'idle/measured | {"layout":"measured","hidden":{"horizontal":false,"vertical":false},"thumbSize":{"width":38,"height":38},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | [{"type":"measure","timing":"after-render"}]',
		'measured/empty': 'idle/measured-overflow-placed | {"layout":"measured"} | []',
		'measured/fits':
			'idle/measured | {"layout":"measured","thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":0,"shrunk":null}}} | []',
		'measured/no-viewport': 'idle-overflow-placed | {} | []',
		'measured/unrendered': 'idle-overflow-placed | {} | []',
		scrolled:
			'idle/measured@pending | {"layout":"measured","hidden":{"horizontal":false,"vertical":false},"thumbSize":{"width":38,"height":38},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":1}},"timers":1} | [{"type":"measure","timing":"after-render"},{"type":"start-timer","wait":{"kind":"scroll-end","timer":1},"delay":100}]',
		'scrolled/no-viewport': 'idle-overflow-placed | {} | []',
		'scrolled/unrendered': 'idle-overflow-placed | {} | []',
		'gesture-scrolled':
			'idle-overflow-placed*scrolling | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'gesture-scrolled/same': 'idle-overflow-placed | {} | []',
		'viewport-mounted':
			'idle-overflow-placed | {} | [{"type":"probe-hover","viewport":"v"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"v"},"delay":0}]',
		'viewport-mounted/replaced-viewport': 'idle-overflow-placed | {} | []',
		'hover-probed': 'idle-overflow-placed | {"hovering":true} | []',
		'hover-probed/not-hovered': 'idle-overflow-placed | {} | []',
		'hover-probed/replaced-viewport': 'idle-overflow-placed | {} | []',
		'viewport-interacted': 'idle-overflow-placed+user | {"source":{"kind":"user"}} | []',
		'pointer-moved': 'idle-overflow-placed | {"hovering":true} | []',
		'pointer-moved/outside': 'idle-overflow-placed | {} | []',
		'pointer-moved/touch': 'idle-overflow-placed^touch | {"source":{"kind":"touch"}} | []',
		'pointer-pressed': 'idle-overflow-placed | {} | []',
		'pointer-pressed/touch': 'idle-overflow-placed^touch | {"source":{"kind":"touch"}} | []',
		'pointer-left': 'idle-overflow-placed | {} | []',
		'track-pressed':
			'dragging-overflow-placed~snap?awaiting | {"kind":"dragging","pointerId":1,"orientation":"vertical","startPointer":160,"startScroll":{"kind":"awaiting-report"},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'idle-overflow-placed | {} | []',
		'track-pressed/on-thumb': 'idle-overflow-placed | {} | []',
		'track-pressed/no-thumb': 'idle-overflow-placed | {} | []',
		'track-pressed/full-track': 'idle-overflow-placed | {} | []',
		'thumb-pressed':
			'dragging-overflow-placed~snap | {"kind":"dragging","pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'idle-overflow-placed | {} | []',
		'thumb-moved': 'idle-overflow-placed | {} | []',
		'thumb-moved/released': 'idle-overflow-placed | {} | []',
		'thumb-moved/other-pointer': 'idle-overflow-placed | {} | []',
		'drag-measured': 'idle-overflow-placed | {} | []',
		'drag-measured/other-pointer': 'idle-overflow-placed | {} | []',
		'drag-measured/no-viewport': 'idle-overflow-placed | {} | []',
		'capture-gained': 'idle-overflow-placed | {} | []',
		'capture-gained/other-pointer': 'idle-overflow-placed | {} | []',
		'capture-gained/other-thumb': 'idle-overflow-placed | {} | []',
		'capture-lost': 'idle-overflow-placed | {} | []',
		'capture-lost/other-pointer': 'idle-overflow-placed | {} | []',
		'capture-lost/other-thumb': 'idle-overflow-placed | {} | []',
		'capture-read/held': 'idle-overflow-placed | {} | []',
		'capture-read/not-held': 'idle-overflow-placed | {} | []',
		'capture-read/other-pointer': 'idle-overflow-placed | {} | []',
		'capture-read/other-thumb': 'idle-overflow-placed | {} | []',
		'pointer-released': 'idle-overflow-placed | {} | []',
		'pointer-released/other': 'idle-overflow-placed | {} | []',
		'pointer-cancelled': 'idle-overflow-placed | {} | []',
		'pointer-cancelled/other': 'idle-overflow-placed | {} | []',
		'scrollbar-wheeled':
			'idle-overflow-placed | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'idle-overflow-placed | {} | []',
		'scrollbar-wheeled/zoom': 'idle-overflow-placed | {} | []',
		'scrollbar-wheeled/zero': 'idle-overflow-placed | {} | []',
		'scrollbar-mouse-pressed': 'idle-overflow-placed | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling': 'idle-overflow-placed | {} | []',
		'wait-ended/scroll-end': 'idle-overflow-placed | {} | []',
		'wait-ended/animations-delay':
			'idle-overflow-placed | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'idle-overflow-placed | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'idle-overflow-placed | {} | []',
		'wait-ended/stale': 'idle-overflow-placed | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'idle/measured': {
		'part-attached/viewport':
			'idle/measured | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-attached/corner':
			'idle/measured | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'idle/measured | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'idle/measured | {} | []',
		'scrollbar-attached': 'idle/measured | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'idle/measured | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'idle/measured | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'idle/measured | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'idle/measured | {} | []',
		'scrollbar-detached':
			'idle/measured | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'idle/measured | {} | []',
		'thumb-attached':
			'idle/measured | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'idle/measured | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}}} | []',
		'thumb-detached/unknown': 'idle/measured | {} | []',
		measured:
			'idle/measured#corner | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | []',
		'measured/empty': 'idle/measured | {} | []',
		'measured/fits':
			'idle/measured | {"hidden":{"horizontal":true,"vertical":true},"thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0}} | [{"type":"measure","timing":"after-render"}]',
		'measured/no-viewport': 'idle/measured | {} | []',
		'measured/unrendered': 'idle/measured | {} | []',
		scrolled:
			'idle/measured#corner@pending | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":1}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scroll-end","timer":1},"delay":100}]',
		'scrolled/no-viewport': 'idle/measured | {} | []',
		'scrolled/unrendered': 'idle/measured | {} | []',
		'gesture-scrolled':
			'idle/measured*scrolling | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'gesture-scrolled/same': 'idle/measured | {} | []',
		'viewport-mounted':
			'idle/measured | {} | [{"type":"probe-hover","viewport":"v"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"v"},"delay":0}]',
		'viewport-mounted/replaced-viewport': 'idle/measured | {} | []',
		'hover-probed': 'idle/measured | {"hovering":true} | []',
		'hover-probed/not-hovered': 'idle/measured | {} | []',
		'hover-probed/replaced-viewport': 'idle/measured | {} | []',
		'viewport-interacted': 'idle/measured+user | {"source":{"kind":"user"}} | []',
		'pointer-moved': 'idle/measured | {"hovering":true} | []',
		'pointer-moved/outside': 'idle/measured | {} | []',
		'pointer-moved/touch': 'idle/measured^touch | {"source":{"kind":"touch"}} | []',
		'pointer-pressed': 'idle/measured | {} | []',
		'pointer-pressed/touch': 'idle/measured^touch | {"source":{"kind":"touch"}} | []',
		'pointer-left': 'idle/measured | {} | []',
		'track-pressed':
			'dragging/measured~snap?awaiting | {"kind":"dragging","pointerId":1,"orientation":"vertical","startPointer":160,"startScroll":{"kind":"awaiting-report"},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'idle/measured | {} | []',
		'track-pressed/on-thumb': 'idle/measured | {} | []',
		'track-pressed/no-thumb': 'idle/measured | {} | []',
		'track-pressed/full-track': 'idle/measured | {} | []',
		'thumb-pressed':
			'dragging/measured~snap | {"kind":"dragging","pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'idle/measured | {} | []',
		'thumb-moved': 'idle/measured | {} | []',
		'thumb-moved/released': 'idle/measured | {} | []',
		'thumb-moved/other-pointer': 'idle/measured | {} | []',
		'drag-measured': 'idle/measured | {} | []',
		'drag-measured/other-pointer': 'idle/measured | {} | []',
		'drag-measured/no-viewport': 'idle/measured | {} | []',
		'capture-gained': 'idle/measured | {} | []',
		'capture-gained/other-pointer': 'idle/measured | {} | []',
		'capture-gained/other-thumb': 'idle/measured | {} | []',
		'capture-lost': 'idle/measured | {} | []',
		'capture-lost/other-pointer': 'idle/measured | {} | []',
		'capture-lost/other-thumb': 'idle/measured | {} | []',
		'capture-read/held': 'idle/measured | {} | []',
		'capture-read/not-held': 'idle/measured | {} | []',
		'capture-read/other-pointer': 'idle/measured | {} | []',
		'capture-read/other-thumb': 'idle/measured | {} | []',
		'pointer-released': 'idle/measured | {} | []',
		'pointer-released/other': 'idle/measured | {} | []',
		'pointer-cancelled': 'idle/measured | {} | []',
		'pointer-cancelled/other': 'idle/measured | {} | []',
		'scrollbar-wheeled':
			'idle/measured | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'idle/measured | {} | []',
		'scrollbar-wheeled/zoom': 'idle/measured | {} | []',
		'scrollbar-wheeled/zero': 'idle/measured | {} | []',
		'scrollbar-mouse-pressed': 'idle/measured | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling': 'idle/measured | {} | []',
		'wait-ended/scroll-end': 'idle/measured | {} | []',
		'wait-ended/animations-delay':
			'idle/measured | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'idle/measured | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'idle/measured | {} | []',
		'wait-ended/stale': 'idle/measured | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'idle/measured#corner%overscroll': {
		'part-attached/viewport':
			'idle/measured#corner%overscroll | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-attached/corner':
			'idle/measured#corner%overscroll | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'idle/measured#corner%overscroll | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'idle/measured#corner%overscroll | {} | []',
		'scrollbar-attached': 'idle/measured#corner%overscroll | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'idle/measured#corner%overscroll | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'idle/measured#corner%overscroll | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'idle/measured#corner%overscroll | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'idle/measured#corner%overscroll | {} | []',
		'scrollbar-detached':
			'idle/measured#corner%overscroll | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'idle/measured#corner%overscroll | {} | []',
		'thumb-attached':
			'idle/measured#corner%overscroll | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'idle/measured#corner%overscroll | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}}} | []',
		'thumb-detached/unknown': 'idle/measured#corner%overscroll | {} | []',
		measured:
			'idle/measured#corner | {"thumbSize":{"width":40,"height":40},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":80,"shrunk":null},"vertical":{"kind":"placed","translate":80,"shrunk":null}}} | []',
		'measured/empty': 'idle/measured#corner%overscroll | {} | []',
		'measured/fits':
			'idle/measured | {"hidden":{"horizontal":true,"vertical":true},"thumbSize":{"width":16,"height":16},"corner":{"kind":"unsized"},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":0,"shrunk":null}}} | [{"type":"measure","timing":"after-render"}]',
		'measured/no-viewport': 'idle/measured#corner%overscroll | {} | []',
		'measured/unrendered': 'idle/measured#corner%overscroll | {} | []',
		scrolled:
			'idle/measured#corner@pending | {"thumbSize":{"width":40,"height":40},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2,"shrunk":null}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":1}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scroll-end","timer":1},"delay":100}]',
		'scrolled/no-viewport': 'idle/measured#corner%overscroll | {} | []',
		'scrolled/unrendered': 'idle/measured#corner%overscroll | {} | []',
		'gesture-scrolled':
			'idle/measured#corner%overscroll*scrolling | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'gesture-scrolled/same': 'idle/measured#corner%overscroll | {} | []',
		'viewport-mounted':
			'idle/measured#corner%overscroll | {} | [{"type":"probe-hover","viewport":"v"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"v"},"delay":0}]',
		'viewport-mounted/replaced-viewport': 'idle/measured#corner%overscroll | {} | []',
		'hover-probed': 'idle/measured#corner%overscroll | {"hovering":true} | []',
		'hover-probed/not-hovered': 'idle/measured#corner%overscroll | {} | []',
		'hover-probed/replaced-viewport': 'idle/measured#corner%overscroll | {} | []',
		'viewport-interacted': 'idle/measured#corner%overscroll+user | {"source":{"kind":"user"}} | []',
		'pointer-moved': 'idle/measured#corner%overscroll | {"hovering":true} | []',
		'pointer-moved/outside': 'idle/measured#corner%overscroll | {} | []',
		'pointer-moved/touch': 'idle/measured#corner%overscroll^touch | {"source":{"kind":"touch"}} | []',
		'pointer-pressed': 'idle/measured#corner%overscroll | {} | []',
		'pointer-pressed/touch': 'idle/measured#corner%overscroll^touch | {"source":{"kind":"touch"}} | []',
		'pointer-left': 'idle/measured#corner%overscroll | {} | []',
		'track-pressed':
			'dragging/measured#corner%overscroll~snap?awaiting | {"kind":"dragging","pointerId":1,"orientation":"vertical","startPointer":160,"startScroll":{"kind":"awaiting-report"},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'idle/measured#corner%overscroll | {} | []',
		'track-pressed/on-thumb': 'idle/measured#corner%overscroll | {} | []',
		'track-pressed/no-thumb': 'idle/measured#corner%overscroll | {} | []',
		'track-pressed/full-track': 'idle/measured#corner%overscroll | {} | []',
		'thumb-pressed':
			'dragging/measured#corner%overscroll~snap | {"kind":"dragging","pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'idle/measured#corner%overscroll | {} | []',
		'thumb-moved': 'idle/measured#corner%overscroll | {} | []',
		'thumb-moved/released': 'idle/measured#corner%overscroll | {} | []',
		'thumb-moved/other-pointer': 'idle/measured#corner%overscroll | {} | []',
		'drag-measured': 'idle/measured#corner%overscroll | {} | []',
		'drag-measured/other-pointer': 'idle/measured#corner%overscroll | {} | []',
		'drag-measured/no-viewport': 'idle/measured#corner%overscroll | {} | []',
		'capture-gained': 'idle/measured#corner%overscroll | {} | []',
		'capture-gained/other-pointer': 'idle/measured#corner%overscroll | {} | []',
		'capture-gained/other-thumb': 'idle/measured#corner%overscroll | {} | []',
		'capture-lost': 'idle/measured#corner%overscroll | {} | []',
		'capture-lost/other-pointer': 'idle/measured#corner%overscroll | {} | []',
		'capture-lost/other-thumb': 'idle/measured#corner%overscroll | {} | []',
		'capture-read/held': 'idle/measured#corner%overscroll | {} | []',
		'capture-read/not-held': 'idle/measured#corner%overscroll | {} | []',
		'capture-read/other-pointer': 'idle/measured#corner%overscroll | {} | []',
		'capture-read/other-thumb': 'idle/measured#corner%overscroll | {} | []',
		'pointer-released': 'idle/measured#corner%overscroll | {} | []',
		'pointer-released/other': 'idle/measured#corner%overscroll | {} | []',
		'pointer-cancelled': 'idle/measured#corner%overscroll | {} | []',
		'pointer-cancelled/other': 'idle/measured#corner%overscroll | {} | []',
		'scrollbar-wheeled':
			'idle/measured#corner%overscroll | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'idle/measured#corner%overscroll | {} | []',
		'scrollbar-wheeled/zoom': 'idle/measured#corner%overscroll | {} | []',
		'scrollbar-wheeled/zero': 'idle/measured#corner%overscroll | {} | []',
		'scrollbar-mouse-pressed':
			'idle/measured#corner%overscroll | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling': 'idle/measured#corner%overscroll | {} | []',
		'wait-ended/scroll-end': 'idle/measured#corner%overscroll | {} | []',
		'wait-ended/animations-delay':
			'idle/measured#corner%overscroll | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'idle/measured#corner%overscroll | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'idle/measured#corner%overscroll | {} | []',
		'wait-ended/stale': 'idle/measured#corner%overscroll | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'idle/measured+user@pending': {
		'part-attached/viewport':
			'idle/measured+user@pending | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-attached/corner':
			'idle/measured+user@pending | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'idle/measured+user@pending | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'idle/measured+user@pending | {} | []',
		'scrollbar-attached': 'idle/measured+user@pending | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'idle/measured+user@pending | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'idle/measured+user@pending | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'idle/measured+user@pending | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'idle/measured+user@pending | {} | []',
		'scrollbar-detached':
			'idle/measured+user@pending | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'idle/measured+user@pending | {} | []',
		'thumb-attached':
			'idle/measured+user@pending | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'idle/measured+user@pending | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}}} | []',
		'thumb-detached/unknown': 'idle/measured+user@pending | {} | []',
		measured:
			'idle/measured#corner+user@pending | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | []',
		'measured/empty': 'idle/measured+user@pending | {} | []',
		'measured/fits':
			'idle/measured+user@pending | {"hidden":{"horizontal":true,"vertical":true},"thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0}} | [{"type":"measure","timing":"after-render"}]',
		'measured/no-viewport': 'idle/measured+user@pending | {} | []',
		'measured/unrendered': 'idle/measured+user@pending | {} | []',
		scrolled:
			'idle/measured#corner+user*scrolling@pending | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"position":{"x":0,"y":10},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":3}}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":4}},"timers":4} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3},"delay":500},{"type":"cancel-timer","wait":{"kind":"scroll-end","timer":2}},{"type":"start-timer","wait":{"kind":"scroll-end","timer":4},"delay":100}]',
		'scrolled/no-viewport': 'idle/measured+user@pending | {} | []',
		'scrolled/unrendered': 'idle/measured+user@pending | {} | []',
		'gesture-scrolled':
			'idle/measured+user*scrolling@pending | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":3}}},"timers":3} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3},"delay":500}]',
		'gesture-scrolled/same': 'idle/measured+user@pending | {} | []',
		'viewport-mounted':
			'idle/measured+user@pending | {} | [{"type":"probe-hover","viewport":"v"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"v"},"delay":0}]',
		'viewport-mounted/replaced-viewport': 'idle/measured+user@pending | {} | []',
		'hover-probed': 'idle/measured+user@pending | {"hovering":true} | []',
		'hover-probed/not-hovered': 'idle/measured+user@pending | {} | []',
		'hover-probed/replaced-viewport': 'idle/measured+user@pending | {} | []',
		'viewport-interacted': 'idle/measured+user@pending | {} | []',
		'pointer-moved': 'idle/measured+user@pending | {"hovering":true} | []',
		'pointer-moved/outside': 'idle/measured+user@pending | {} | []',
		'pointer-moved/touch': 'idle/measured+user^touch@pending | {"source":{"kind":"touch-user"}} | []',
		'pointer-pressed': 'idle/measured+user@pending | {} | []',
		'pointer-pressed/touch': 'idle/measured+user^touch@pending | {"source":{"kind":"touch-user"}} | []',
		'pointer-left': 'idle/measured+user@pending | {} | []',
		'track-pressed':
			'dragging/measured+user~snap@pending?awaiting | {"kind":"dragging","pointerId":1,"orientation":"vertical","startPointer":160,"startScroll":{"kind":"awaiting-report"},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'idle/measured+user@pending | {} | []',
		'track-pressed/on-thumb': 'idle/measured+user@pending | {} | []',
		'track-pressed/no-thumb': 'idle/measured+user@pending | {} | []',
		'track-pressed/full-track': 'idle/measured+user@pending | {} | []',
		'thumb-pressed':
			'dragging/measured+user~snap@pending | {"kind":"dragging","pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'idle/measured+user@pending | {} | []',
		'thumb-moved': 'idle/measured+user@pending | {} | []',
		'thumb-moved/released': 'idle/measured+user@pending | {} | []',
		'thumb-moved/other-pointer': 'idle/measured+user@pending | {} | []',
		'drag-measured': 'idle/measured+user@pending | {} | []',
		'drag-measured/other-pointer': 'idle/measured+user@pending | {} | []',
		'drag-measured/no-viewport': 'idle/measured+user@pending | {} | []',
		'capture-gained': 'idle/measured+user@pending | {} | []',
		'capture-gained/other-pointer': 'idle/measured+user@pending | {} | []',
		'capture-gained/other-thumb': 'idle/measured+user@pending | {} | []',
		'capture-lost': 'idle/measured+user@pending | {} | []',
		'capture-lost/other-pointer': 'idle/measured+user@pending | {} | []',
		'capture-lost/other-thumb': 'idle/measured+user@pending | {} | []',
		'capture-read/held': 'idle/measured+user@pending | {} | []',
		'capture-read/not-held': 'idle/measured+user@pending | {} | []',
		'capture-read/other-pointer': 'idle/measured+user@pending | {} | []',
		'capture-read/other-thumb': 'idle/measured+user@pending | {} | []',
		'pointer-released': 'idle/measured+user@pending | {} | []',
		'pointer-released/other': 'idle/measured+user@pending | {} | []',
		'pointer-cancelled': 'idle/measured+user@pending | {} | []',
		'pointer-cancelled/other': 'idle/measured+user@pending | {} | []',
		'scrollbar-wheeled':
			'idle/measured+user@pending | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'idle/measured+user@pending | {} | []',
		'scrollbar-wheeled/zoom': 'idle/measured+user@pending | {} | []',
		'scrollbar-wheeled/zero': 'idle/measured+user@pending | {} | []',
		'scrollbar-mouse-pressed': 'idle/measured+user@pending | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling': 'idle/measured+user@pending | {} | []',
		'wait-ended/scroll-end': 'idle/measured | {"source":{"kind":"programmatic"},"scrollEnd":{"kind":"none"}} | []',
		'wait-ended/animations-delay':
			'idle/measured+user@pending | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'idle/measured+user@pending | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'idle/measured+user@pending | {} | []',
		'wait-ended/stale': 'idle/measured+user@pending | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'idle/measured^touch': {
		'part-attached/viewport':
			'idle/measured^touch | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-attached/corner':
			'idle/measured^touch | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'idle/measured^touch | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'idle/measured^touch | {} | []',
		'scrollbar-attached': 'idle/measured^touch | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'idle/measured^touch | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'idle/measured^touch | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'idle/measured^touch | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'idle/measured^touch | {} | []',
		'scrollbar-detached':
			'idle/measured^touch | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'idle/measured^touch | {} | []',
		'thumb-attached':
			'idle/measured^touch | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'idle/measured^touch | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}}} | []',
		'thumb-detached/unknown': 'idle/measured^touch | {} | []',
		measured:
			'idle/measured#corner^touch | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | []',
		'measured/empty': 'idle/measured^touch | {} | []',
		'measured/fits':
			'idle/measured^touch | {"hidden":{"horizontal":true,"vertical":true},"thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0}} | [{"type":"measure","timing":"after-render"}]',
		'measured/no-viewport': 'idle/measured^touch | {} | []',
		'measured/unrendered': 'idle/measured^touch | {} | []',
		scrolled:
			'idle/measured#corner^touch*scrolling@pending | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"position":{"x":0,"y":10},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":2}},"timers":2} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500},{"type":"start-timer","wait":{"kind":"scroll-end","timer":2},"delay":100}]',
		'scrolled/no-viewport': 'idle/measured^touch | {} | []',
		'scrolled/unrendered': 'idle/measured^touch | {} | []',
		'gesture-scrolled':
			'idle/measured^touch*scrolling | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'gesture-scrolled/same': 'idle/measured^touch | {} | []',
		'viewport-mounted':
			'idle/measured^touch | {} | [{"type":"probe-hover","viewport":"v"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"v"},"delay":0}]',
		'viewport-mounted/replaced-viewport': 'idle/measured^touch | {} | []',
		'hover-probed': 'idle/measured^touch | {"hovering":true} | []',
		'hover-probed/not-hovered': 'idle/measured^touch | {} | []',
		'hover-probed/replaced-viewport': 'idle/measured^touch | {} | []',
		'viewport-interacted': 'idle/measured+user^touch | {"source":{"kind":"touch-user"}} | []',
		'pointer-moved': 'idle/measured | {"hovering":true,"source":{"kind":"programmatic"}} | []',
		'pointer-moved/outside': 'idle/measured | {"source":{"kind":"programmatic"}} | []',
		'pointer-moved/touch': 'idle/measured^touch | {} | []',
		'pointer-pressed': 'idle/measured | {"source":{"kind":"programmatic"}} | []',
		'pointer-pressed/touch': 'idle/measured^touch | {} | []',
		'pointer-left': 'idle/measured^touch | {} | []',
		'track-pressed':
			'dragging/measured^touch~snap?awaiting | {"kind":"dragging","pointerId":1,"orientation":"vertical","startPointer":160,"startScroll":{"kind":"awaiting-report"},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'idle/measured^touch | {} | []',
		'track-pressed/on-thumb': 'idle/measured^touch | {} | []',
		'track-pressed/no-thumb': 'idle/measured^touch | {} | []',
		'track-pressed/full-track': 'idle/measured^touch | {} | []',
		'thumb-pressed':
			'dragging/measured^touch~snap | {"kind":"dragging","pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'idle/measured^touch | {} | []',
		'thumb-moved': 'idle/measured^touch | {} | []',
		'thumb-moved/released': 'idle/measured^touch | {} | []',
		'thumb-moved/other-pointer': 'idle/measured^touch | {} | []',
		'drag-measured': 'idle/measured^touch | {} | []',
		'drag-measured/other-pointer': 'idle/measured^touch | {} | []',
		'drag-measured/no-viewport': 'idle/measured^touch | {} | []',
		'capture-gained': 'idle/measured^touch | {} | []',
		'capture-gained/other-pointer': 'idle/measured^touch | {} | []',
		'capture-gained/other-thumb': 'idle/measured^touch | {} | []',
		'capture-lost': 'idle/measured^touch | {} | []',
		'capture-lost/other-pointer': 'idle/measured^touch | {} | []',
		'capture-lost/other-thumb': 'idle/measured^touch | {} | []',
		'capture-read/held': 'idle/measured^touch | {} | []',
		'capture-read/not-held': 'idle/measured^touch | {} | []',
		'capture-read/other-pointer': 'idle/measured^touch | {} | []',
		'capture-read/other-thumb': 'idle/measured^touch | {} | []',
		'pointer-released': 'idle/measured^touch | {} | []',
		'pointer-released/other': 'idle/measured^touch | {} | []',
		'pointer-cancelled': 'idle/measured^touch | {} | []',
		'pointer-cancelled/other': 'idle/measured^touch | {} | []',
		'scrollbar-wheeled':
			'idle/measured^touch | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'idle/measured^touch | {} | []',
		'scrollbar-wheeled/zoom': 'idle/measured^touch | {} | []',
		'scrollbar-wheeled/zero': 'idle/measured^touch | {} | []',
		'scrollbar-mouse-pressed': 'idle/measured^touch | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling': 'idle/measured^touch | {} | []',
		'wait-ended/scroll-end': 'idle/measured^touch | {} | []',
		'wait-ended/animations-delay':
			'idle/measured^touch | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'idle/measured^touch | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'idle/measured^touch | {} | []',
		'wait-ended/stale': 'idle/measured^touch | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'idle/measured+user^touch': {
		'part-attached/viewport':
			'idle/measured+user^touch | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-attached/corner':
			'idle/measured+user^touch | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'idle/measured+user^touch | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'idle/measured+user^touch | {} | []',
		'scrollbar-attached': 'idle/measured+user^touch | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'idle/measured+user^touch | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'idle/measured+user^touch | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'idle/measured+user^touch | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'idle/measured+user^touch | {} | []',
		'scrollbar-detached':
			'idle/measured+user^touch | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'idle/measured+user^touch | {} | []',
		'thumb-attached':
			'idle/measured+user^touch | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'idle/measured+user^touch | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}}} | []',
		'thumb-detached/unknown': 'idle/measured+user^touch | {} | []',
		measured:
			'idle/measured#corner+user^touch | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | []',
		'measured/empty': 'idle/measured+user^touch | {} | []',
		'measured/fits':
			'idle/measured+user^touch | {"hidden":{"horizontal":true,"vertical":true},"thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0}} | [{"type":"measure","timing":"after-render"}]',
		'measured/no-viewport': 'idle/measured+user^touch | {} | []',
		'measured/unrendered': 'idle/measured+user^touch | {} | []',
		scrolled:
			'idle/measured#corner+user^touch*scrolling@pending | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"position":{"x":0,"y":10},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":2}},"timers":2} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500},{"type":"start-timer","wait":{"kind":"scroll-end","timer":2},"delay":100}]',
		'scrolled/no-viewport': 'idle/measured+user^touch | {} | []',
		'scrolled/unrendered': 'idle/measured+user^touch | {} | []',
		'gesture-scrolled':
			'idle/measured+user^touch*scrolling | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'gesture-scrolled/same': 'idle/measured+user^touch | {} | []',
		'viewport-mounted':
			'idle/measured+user^touch | {} | [{"type":"probe-hover","viewport":"v"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"v"},"delay":0}]',
		'viewport-mounted/replaced-viewport': 'idle/measured+user^touch | {} | []',
		'hover-probed': 'idle/measured+user^touch | {"hovering":true} | []',
		'hover-probed/not-hovered': 'idle/measured+user^touch | {} | []',
		'hover-probed/replaced-viewport': 'idle/measured+user^touch | {} | []',
		'viewport-interacted': 'idle/measured+user^touch | {} | []',
		'pointer-moved': 'idle/measured+user | {"hovering":true,"source":{"kind":"user"}} | []',
		'pointer-moved/outside': 'idle/measured+user | {"source":{"kind":"user"}} | []',
		'pointer-moved/touch': 'idle/measured+user^touch | {} | []',
		'pointer-pressed': 'idle/measured+user | {"source":{"kind":"user"}} | []',
		'pointer-pressed/touch': 'idle/measured+user^touch | {} | []',
		'pointer-left': 'idle/measured+user^touch | {} | []',
		'track-pressed':
			'dragging/measured+user^touch~snap?awaiting | {"kind":"dragging","pointerId":1,"orientation":"vertical","startPointer":160,"startScroll":{"kind":"awaiting-report"},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'idle/measured+user^touch | {} | []',
		'track-pressed/on-thumb': 'idle/measured+user^touch | {} | []',
		'track-pressed/no-thumb': 'idle/measured+user^touch | {} | []',
		'track-pressed/full-track': 'idle/measured+user^touch | {} | []',
		'thumb-pressed':
			'dragging/measured+user^touch~snap | {"kind":"dragging","pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'idle/measured+user^touch | {} | []',
		'thumb-moved': 'idle/measured+user^touch | {} | []',
		'thumb-moved/released': 'idle/measured+user^touch | {} | []',
		'thumb-moved/other-pointer': 'idle/measured+user^touch | {} | []',
		'drag-measured': 'idle/measured+user^touch | {} | []',
		'drag-measured/other-pointer': 'idle/measured+user^touch | {} | []',
		'drag-measured/no-viewport': 'idle/measured+user^touch | {} | []',
		'capture-gained': 'idle/measured+user^touch | {} | []',
		'capture-gained/other-pointer': 'idle/measured+user^touch | {} | []',
		'capture-gained/other-thumb': 'idle/measured+user^touch | {} | []',
		'capture-lost': 'idle/measured+user^touch | {} | []',
		'capture-lost/other-pointer': 'idle/measured+user^touch | {} | []',
		'capture-lost/other-thumb': 'idle/measured+user^touch | {} | []',
		'capture-read/held': 'idle/measured+user^touch | {} | []',
		'capture-read/not-held': 'idle/measured+user^touch | {} | []',
		'capture-read/other-pointer': 'idle/measured+user^touch | {} | []',
		'capture-read/other-thumb': 'idle/measured+user^touch | {} | []',
		'pointer-released': 'idle/measured+user^touch | {} | []',
		'pointer-released/other': 'idle/measured+user^touch | {} | []',
		'pointer-cancelled': 'idle/measured+user^touch | {} | []',
		'pointer-cancelled/other': 'idle/measured+user^touch | {} | []',
		'scrollbar-wheeled':
			'idle/measured+user^touch | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'idle/measured+user^touch | {} | []',
		'scrollbar-wheeled/zoom': 'idle/measured+user^touch | {} | []',
		'scrollbar-wheeled/zero': 'idle/measured+user^touch | {} | []',
		'scrollbar-mouse-pressed': 'idle/measured+user^touch | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling': 'idle/measured+user^touch | {} | []',
		'wait-ended/scroll-end': 'idle/measured+user^touch | {} | []',
		'wait-ended/animations-delay':
			'idle/measured+user^touch | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'idle/measured+user^touch | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'idle/measured+user^touch | {} | []',
		'wait-ended/stale': 'idle/measured+user^touch | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'dragging/measured~snap*scrolling': {
		'part-attached/viewport':
			'dragging/measured~snap*scrolling | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-attached/corner':
			'dragging/measured~snap*scrolling | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'dragging/measured~snap*scrolling | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'dragging/measured~snap*scrolling | {} | []',
		'scrollbar-attached': 'dragging/measured~snap*scrolling | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'dragging/measured~snap*scrolling | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'dragging/measured~snap*scrolling!lost | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}},"capture":{"kind":"lost"}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'dragging/measured~snap*scrolling | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'dragging/measured~snap*scrolling | {} | []',
		'scrollbar-detached':
			'dragging/measured~snap*scrolling | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'dragging/measured~snap*scrolling | {} | []',
		'thumb-attached':
			'dragging/measured~snap*scrolling | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'dragging/measured~snap*scrolling!lost | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}},"capture":{"kind":"lost"}} | []',
		'thumb-detached/unknown': 'dragging/measured~snap*scrolling | {} | []',
		measured:
			'dragging/measured#corner~snap*scrolling | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | []',
		'measured/empty': 'dragging/measured~snap*scrolling | {} | []',
		'measured/fits':
			'dragging/measured~snap*scrolling | {"hidden":{"horizontal":true,"vertical":true},"thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0}} | [{"type":"measure","timing":"after-render"}]',
		'measured/no-viewport': 'dragging/measured~snap*scrolling | {} | []',
		'measured/unrendered': 'dragging/measured~snap*scrolling | {} | []',
		scrolled:
			'dragging/measured#corner~snap*scrolling@pending | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":4}},"timers":4} | [{"type":"start-timer","wait":{"kind":"scroll-end","timer":4},"delay":100}]',
		'scrolled/no-viewport': 'dragging/measured~snap*scrolling | {} | []',
		'scrolled/unrendered': 'dragging/measured~snap*scrolling | {} | []',
		'gesture-scrolled':
			'dragging/measured~snap*scrolling | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":4}}},"timers":4} | [{"type":"cancel-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3}},{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":4},"delay":500}]',
		'gesture-scrolled/same': 'dragging/measured~snap*scrolling | {} | []',
		'viewport-mounted':
			'dragging/measured~snap*scrolling | {} | [{"type":"probe-hover","viewport":"v"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"v"},"delay":0}]',
		'viewport-mounted/replaced-viewport': 'dragging/measured~snap*scrolling | {} | []',
		'hover-probed': 'dragging/measured~snap*scrolling | {"hovering":true} | []',
		'hover-probed/not-hovered': 'dragging/measured~snap*scrolling | {} | []',
		'hover-probed/replaced-viewport': 'dragging/measured~snap*scrolling | {} | []',
		'viewport-interacted': 'dragging/measured+user~snap*scrolling | {"source":{"kind":"user"}} | []',
		'pointer-moved': 'dragging/measured~snap*scrolling | {"hovering":true} | []',
		'pointer-moved/outside': 'dragging/measured~snap*scrolling | {} | []',
		'pointer-moved/touch': 'dragging/measured^touch~snap*scrolling | {"source":{"kind":"touch"}} | []',
		'pointer-pressed': 'dragging/measured~snap*scrolling | {} | []',
		'pointer-pressed/touch': 'dragging/measured^touch~snap*scrolling | {"source":{"kind":"touch"}} | []',
		'pointer-left': 'dragging/measured~snap*scrolling | {} | []',
		'track-pressed':
			'dragging/measured~snap*scrolling?awaiting | {"startPointer":160,"startScroll":{"kind":"awaiting-report"}} | [{"type":"release-pointer","thumb":"ty","pointerId":1},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'dragging/measured~snap*scrolling | {} | []',
		'track-pressed/on-thumb': 'dragging/measured~snap*scrolling | {} | []',
		'track-pressed/no-thumb': 'dragging/measured~snap*scrolling | {} | []',
		'track-pressed/full-track': 'dragging/measured~snap*scrolling | {} | []',
		'thumb-pressed':
			'dragging/measured~snap*scrolling | {"pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0}} | [{"type":"release-pointer","thumb":"ty","pointerId":1},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'dragging/measured~snap*scrolling | {} | []',
		'thumb-moved':
			'dragging/measured~snap*scrolling | {} | [{"type":"measure-drag","pointer":{"pointerId":1,"button":0,"buttons":1,"clientX":100,"clientY":160},"source":"move"}]',
		'thumb-moved/released':
			'idle/measured | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"still"}},"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"},{"type":"cancel-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3}}]',
		'thumb-moved/other-pointer': 'dragging/measured~snap*scrolling | {} | []',
		'drag-measured':
			'dragging/measured~snap*scrolling | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":4}}},"timers":4} | [{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":900,"report":false},{"type":"prevent-default","source":"move"},{"type":"cancel-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3}},{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":4},"delay":500}]',
		'drag-measured/other-pointer': 'dragging/measured~snap*scrolling | {} | []',
		'drag-measured/no-viewport': 'dragging/measured~snap*scrolling | {} | []',
		'capture-gained': 'dragging/measured~snap*scrolling!held | {"capture":{"kind":"held"}} | []',
		'capture-gained/other-pointer': 'dragging/measured~snap*scrolling | {} | []',
		'capture-gained/other-thumb': 'dragging/measured~snap*scrolling | {} | []',
		'capture-lost': 'dragging/measured~snap*scrolling!lost | {"capture":{"kind":"lost"}} | []',
		'capture-lost/other-pointer': 'dragging/measured~snap*scrolling | {} | []',
		'capture-lost/other-thumb': 'dragging/measured~snap*scrolling | {} | []',
		'capture-read/held': 'dragging/measured~snap*scrolling!held | {"capture":{"kind":"held"}} | []',
		'capture-read/not-held': 'dragging/measured~snap*scrolling!lost | {"capture":{"kind":"lost"}} | []',
		'capture-read/other-pointer': 'dragging/measured~snap*scrolling | {} | []',
		'capture-read/other-thumb': 'dragging/measured~snap*scrolling | {} | []',
		'pointer-released':
			'idle/measured | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"still"}},"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"},{"type":"cancel-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3}}]',
		'pointer-released/other': 'dragging/measured~snap*scrolling | {} | []',
		'pointer-cancelled':
			'idle/measured | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"still"}},"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"},{"type":"cancel-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":3}}]',
		'pointer-cancelled/other': 'dragging/measured~snap*scrolling | {} | []',
		'scrollbar-wheeled':
			'dragging/measured~snap*scrolling | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'dragging/measured~snap*scrolling | {} | []',
		'scrollbar-wheeled/zoom': 'dragging/measured~snap*scrolling | {} | []',
		'scrollbar-wheeled/zero': 'dragging/measured~snap*scrolling | {} | []',
		'scrollbar-mouse-pressed':
			'dragging/measured~snap*scrolling | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling':
			'dragging/measured~snap | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"still"}}} | []',
		'wait-ended/scroll-end': 'dragging/measured~snap*scrolling | {} | []',
		'wait-ended/animations-delay':
			'dragging/measured~snap*scrolling | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'dragging/measured~snap*scrolling | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'dragging/measured~snap*scrolling | {} | []',
		'wait-ended/stale': 'dragging/measured~snap*scrolling | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'dragging/measured~snap?awaiting': {
		'part-attached/viewport':
			'dragging/measured~snap?awaiting | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-attached/corner':
			'dragging/measured~snap?awaiting | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'dragging/measured~snap?awaiting | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'dragging/measured~snap?awaiting | {} | []',
		'scrollbar-attached': 'dragging/measured~snap?awaiting | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'dragging/measured~snap?awaiting | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'dragging/measured~snap?awaiting!lost | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}},"capture":{"kind":"lost"}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'dragging/measured~snap?awaiting | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'dragging/measured~snap?awaiting | {} | []',
		'scrollbar-detached':
			'dragging/measured~snap?awaiting | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'dragging/measured~snap?awaiting | {} | []',
		'thumb-attached':
			'dragging/measured~snap?awaiting | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'dragging/measured~snap?awaiting!lost | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}},"capture":{"kind":"lost"}} | []',
		'thumb-detached/unknown': 'dragging/measured~snap?awaiting | {} | []',
		measured:
			'dragging/measured#corner~snap?awaiting | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | []',
		'measured/empty': 'dragging/measured~snap?awaiting | {} | []',
		'measured/fits':
			'dragging/measured~snap?awaiting | {"hidden":{"horizontal":true,"vertical":true},"thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0}} | [{"type":"measure","timing":"after-render"}]',
		'measured/no-viewport': 'dragging/measured~snap?awaiting | {} | []',
		'measured/unrendered': 'dragging/measured~snap?awaiting | {} | []',
		scrolled:
			'dragging/measured#corner~snap@pending?awaiting | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":1}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scroll-end","timer":1},"delay":100}]',
		'scrolled/no-viewport': 'dragging/measured~snap?awaiting | {} | []',
		'scrolled/unrendered': 'dragging/measured~snap?awaiting | {} | []',
		'gesture-scrolled':
			'dragging/measured~snap*scrolling | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1,"startScroll":{"kind":"reported","scroll":50}} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'gesture-scrolled/same': 'dragging/measured~snap | {"startScroll":{"kind":"reported","scroll":0}} | []',
		'viewport-mounted':
			'dragging/measured~snap?awaiting | {} | [{"type":"probe-hover","viewport":"v"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"v"},"delay":0}]',
		'viewport-mounted/replaced-viewport': 'dragging/measured~snap?awaiting | {} | []',
		'hover-probed': 'dragging/measured~snap?awaiting | {"hovering":true} | []',
		'hover-probed/not-hovered': 'dragging/measured~snap?awaiting | {} | []',
		'hover-probed/replaced-viewport': 'dragging/measured~snap?awaiting | {} | []',
		'viewport-interacted': 'dragging/measured+user~snap?awaiting | {"source":{"kind":"user"}} | []',
		'pointer-moved': 'dragging/measured~snap?awaiting | {"hovering":true} | []',
		'pointer-moved/outside': 'dragging/measured~snap?awaiting | {} | []',
		'pointer-moved/touch': 'dragging/measured^touch~snap?awaiting | {"source":{"kind":"touch"}} | []',
		'pointer-pressed': 'dragging/measured~snap?awaiting | {} | []',
		'pointer-pressed/touch': 'dragging/measured^touch~snap?awaiting | {"source":{"kind":"touch"}} | []',
		'pointer-left': 'dragging/measured~snap?awaiting | {} | []',
		'track-pressed':
			'dragging/measured~snap?awaiting | {} | [{"type":"release-pointer","thumb":"ty","pointerId":1},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'dragging/measured~snap?awaiting | {} | []',
		'track-pressed/on-thumb': 'dragging/measured~snap?awaiting | {} | []',
		'track-pressed/no-thumb': 'dragging/measured~snap?awaiting | {} | []',
		'track-pressed/full-track': 'dragging/measured~snap?awaiting | {} | []',
		'thumb-pressed':
			'dragging/measured~snap | {"pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0}} | [{"type":"release-pointer","thumb":"ty","pointerId":1},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'dragging/measured~snap?awaiting | {} | []',
		'thumb-moved':
			'dragging/measured~snap?awaiting | {} | [{"type":"measure-drag","pointer":{"pointerId":1,"button":0,"buttons":1,"clientX":100,"clientY":160},"source":"move"}]',
		'thumb-moved/released':
			'idle/measured | {"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"}]',
		'thumb-moved/other-pointer': 'dragging/measured~snap?awaiting | {} | []',
		'drag-measured':
			'dragging/measured~snap*scrolling?awaiting | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":0,"report":false},{"type":"prevent-default","source":"move"},{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'drag-measured/other-pointer': 'dragging/measured~snap?awaiting | {} | []',
		'drag-measured/no-viewport': 'dragging/measured~snap?awaiting | {} | []',
		'capture-gained': 'dragging/measured~snap?awaiting!held | {"capture":{"kind":"held"}} | []',
		'capture-gained/other-pointer': 'dragging/measured~snap?awaiting | {} | []',
		'capture-gained/other-thumb': 'dragging/measured~snap?awaiting | {} | []',
		'capture-lost': 'dragging/measured~snap?awaiting!lost | {"capture":{"kind":"lost"}} | []',
		'capture-lost/other-pointer': 'dragging/measured~snap?awaiting | {} | []',
		'capture-lost/other-thumb': 'dragging/measured~snap?awaiting | {} | []',
		'capture-read/held': 'dragging/measured~snap?awaiting!held | {"capture":{"kind":"held"}} | []',
		'capture-read/not-held': 'dragging/measured~snap?awaiting!lost | {"capture":{"kind":"lost"}} | []',
		'capture-read/other-pointer': 'dragging/measured~snap?awaiting | {} | []',
		'capture-read/other-thumb': 'dragging/measured~snap?awaiting | {} | []',
		'pointer-released': 'idle/measured | {"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"}]',
		'pointer-released/other': 'dragging/measured~snap?awaiting | {} | []',
		'pointer-cancelled': 'idle/measured | {"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"}]',
		'pointer-cancelled/other': 'dragging/measured~snap?awaiting | {} | []',
		'scrollbar-wheeled':
			'dragging/measured~snap?awaiting | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'dragging/measured~snap?awaiting | {} | []',
		'scrollbar-wheeled/zoom': 'dragging/measured~snap?awaiting | {} | []',
		'scrollbar-wheeled/zero': 'dragging/measured~snap?awaiting | {} | []',
		'scrollbar-mouse-pressed':
			'dragging/measured~snap?awaiting | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling': 'dragging/measured~snap?awaiting | {} | []',
		'wait-ended/scroll-end': 'dragging/measured~snap?awaiting | {} | []',
		'wait-ended/animations-delay':
			'dragging/measured~snap?awaiting | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'dragging/measured~snap?awaiting | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'dragging/measured~snap?awaiting | {} | []',
		'wait-ended/stale': 'dragging/measured~snap?awaiting | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'dragging/measured~snap!held': {
		'part-attached/viewport':
			'dragging/measured~snap!held | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-attached/corner':
			'dragging/measured~snap!held | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'dragging/measured~snap!held | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'dragging/measured~snap!held | {} | []',
		'scrollbar-attached': 'dragging/measured~snap!held | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'dragging/measured~snap!held | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'dragging/measured~snap!lost | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}},"capture":{"kind":"lost"}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'dragging/measured~snap!held | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'dragging/measured~snap!held | {} | []',
		'scrollbar-detached':
			'dragging/measured~snap!held | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'dragging/measured~snap!held | {} | []',
		'thumb-attached':
			'dragging/measured~snap!held | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'dragging/measured~snap!lost | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}},"capture":{"kind":"lost"}} | []',
		'thumb-detached/unknown': 'dragging/measured~snap!held | {} | []',
		measured:
			'dragging/measured#corner~snap!held | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | []',
		'measured/empty': 'dragging/measured~snap!held | {} | []',
		'measured/fits':
			'dragging/measured~snap!held | {"hidden":{"horizontal":true,"vertical":true},"thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0}} | [{"type":"measure","timing":"after-render"}]',
		'measured/no-viewport': 'dragging/measured~snap!held | {} | []',
		'measured/unrendered': 'dragging/measured~snap!held | {} | []',
		scrolled:
			'dragging/measured#corner~snap@pending!held | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":1}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scroll-end","timer":1},"delay":100}]',
		'scrolled/no-viewport': 'dragging/measured~snap!held | {} | []',
		'scrolled/unrendered': 'dragging/measured~snap!held | {} | []',
		'gesture-scrolled':
			'dragging/measured~snap*scrolling!held | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'gesture-scrolled/same': 'dragging/measured~snap!held | {} | []',
		'viewport-mounted':
			'dragging/measured~snap!held | {} | [{"type":"probe-hover","viewport":"v"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"v"},"delay":0}]',
		'viewport-mounted/replaced-viewport': 'dragging/measured~snap!held | {} | []',
		'hover-probed': 'dragging/measured~snap!held | {"hovering":true} | []',
		'hover-probed/not-hovered': 'dragging/measured~snap!held | {} | []',
		'hover-probed/replaced-viewport': 'dragging/measured~snap!held | {} | []',
		'viewport-interacted': 'dragging/measured+user~snap!held | {"source":{"kind":"user"}} | []',
		'pointer-moved': 'dragging/measured~snap!held | {"hovering":true} | []',
		'pointer-moved/outside': 'dragging/measured~snap!held | {} | []',
		'pointer-moved/touch': 'dragging/measured^touch~snap!held | {"source":{"kind":"touch"}} | []',
		'pointer-pressed': 'dragging/measured~snap!held | {} | []',
		'pointer-pressed/touch': 'dragging/measured^touch~snap!held | {"source":{"kind":"touch"}} | []',
		'pointer-left': 'dragging/measured~snap!held | {} | []',
		'track-pressed':
			'dragging/measured~snap!held | {} | [{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true}]',
		'track-pressed/secondary': 'dragging/measured~snap!held | {} | []',
		'track-pressed/on-thumb': 'dragging/measured~snap!held | {} | []',
		'track-pressed/no-thumb': 'dragging/measured~snap!held | {} | []',
		'track-pressed/full-track': 'dragging/measured~snap!held | {} | []',
		'thumb-pressed': 'dragging/measured~snap!held | {} | []',
		'thumb-pressed/secondary': 'dragging/measured~snap!held | {} | []',
		'thumb-moved':
			'dragging/measured~snap!held | {} | [{"type":"measure-drag","pointer":{"pointerId":1,"button":0,"buttons":1,"clientX":100,"clientY":160},"source":"move"}]',
		'thumb-moved/released':
			'idle/measured | {"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"},{"type":"release-pointer","thumb":"ty","pointerId":1}]',
		'thumb-moved/other-pointer': 'dragging/measured~snap!held | {} | []',
		'drag-measured':
			'dragging/measured~snap*scrolling!held | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":900,"report":false},{"type":"prevent-default","source":"move"},{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'drag-measured/other-pointer': 'dragging/measured~snap!held | {} | []',
		'drag-measured/no-viewport': 'dragging/measured~snap!held | {} | []',
		'capture-gained': 'dragging/measured~snap!held | {} | []',
		'capture-gained/other-pointer': 'dragging/measured~snap!held | {} | []',
		'capture-gained/other-thumb': 'dragging/measured~snap!held | {} | []',
		'capture-lost': 'dragging/measured~snap!lost | {"capture":{"kind":"lost"}} | []',
		'capture-lost/other-pointer': 'dragging/measured~snap!held | {} | []',
		'capture-lost/other-thumb': 'dragging/measured~snap!held | {} | []',
		'capture-read/held': 'dragging/measured~snap!held | {} | []',
		'capture-read/not-held': 'dragging/measured~snap!lost | {"capture":{"kind":"lost"}} | []',
		'capture-read/other-pointer': 'dragging/measured~snap!held | {} | []',
		'capture-read/other-thumb': 'dragging/measured~snap!held | {} | []',
		'pointer-released':
			'idle/measured | {"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"},{"type":"release-pointer","thumb":"ty","pointerId":1}]',
		'pointer-released/other': 'dragging/measured~snap!held | {} | []',
		'pointer-cancelled':
			'idle/measured | {"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"},{"type":"release-pointer","thumb":"ty","pointerId":1}]',
		'pointer-cancelled/other': 'dragging/measured~snap!held | {} | []',
		'scrollbar-wheeled':
			'dragging/measured~snap!held | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'dragging/measured~snap!held | {} | []',
		'scrollbar-wheeled/zoom': 'dragging/measured~snap!held | {} | []',
		'scrollbar-wheeled/zero': 'dragging/measured~snap!held | {} | []',
		'scrollbar-mouse-pressed': 'dragging/measured~snap!held | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling': 'dragging/measured~snap!held | {} | []',
		'wait-ended/scroll-end': 'dragging/measured~snap!held | {} | []',
		'wait-ended/animations-delay':
			'dragging/measured~snap!held | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'dragging/measured~snap!held | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'dragging/measured~snap!held | {} | []',
		'wait-ended/stale': 'dragging/measured~snap!held | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'dragging/measured~snap!lost': {
		'part-attached/viewport':
			'dragging/measured~snap!lost | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-attached/corner':
			'dragging/measured~snap!lost | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'dragging/measured~snap!lost | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'dragging/measured~snap!lost | {} | []',
		'scrollbar-attached': 'dragging/measured~snap!lost | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'dragging/measured~snap!lost | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'dragging/measured~snap!lost | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'dragging/measured~snap!lost | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'dragging/measured~snap!lost | {} | []',
		'scrollbar-detached':
			'dragging/measured~snap!lost | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'dragging/measured~snap!lost | {} | []',
		'thumb-attached':
			'dragging/measured~snap!lost | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'dragging/measured~snap!lost | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}}} | []',
		'thumb-detached/unknown': 'dragging/measured~snap!lost | {} | []',
		measured:
			'dragging/measured#corner~snap!lost | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | []',
		'measured/empty': 'dragging/measured~snap!lost | {} | []',
		'measured/fits':
			'dragging/measured~snap!lost | {"hidden":{"horizontal":true,"vertical":true},"thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0}} | [{"type":"measure","timing":"after-render"}]',
		'measured/no-viewport': 'dragging/measured~snap!lost | {} | []',
		'measured/unrendered': 'dragging/measured~snap!lost | {} | []',
		scrolled:
			'dragging/measured#corner~snap@pending!lost | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":1}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scroll-end","timer":1},"delay":100}]',
		'scrolled/no-viewport': 'dragging/measured~snap!lost | {} | []',
		'scrolled/unrendered': 'dragging/measured~snap!lost | {} | []',
		'gesture-scrolled':
			'dragging/measured~snap*scrolling!lost | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'gesture-scrolled/same': 'dragging/measured~snap!lost | {} | []',
		'viewport-mounted':
			'dragging/measured~snap!lost | {} | [{"type":"probe-hover","viewport":"v"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"v"},"delay":0}]',
		'viewport-mounted/replaced-viewport': 'dragging/measured~snap!lost | {} | []',
		'hover-probed': 'dragging/measured~snap!lost | {"hovering":true} | []',
		'hover-probed/not-hovered': 'dragging/measured~snap!lost | {} | []',
		'hover-probed/replaced-viewport': 'dragging/measured~snap!lost | {} | []',
		'viewport-interacted': 'dragging/measured+user~snap!lost | {"source":{"kind":"user"}} | []',
		'pointer-moved': 'dragging/measured~snap!lost | {"hovering":true} | []',
		'pointer-moved/outside': 'dragging/measured~snap!lost | {} | []',
		'pointer-moved/touch': 'dragging/measured^touch~snap!lost | {"source":{"kind":"touch"}} | []',
		'pointer-pressed': 'dragging/measured~snap!lost | {} | []',
		'pointer-pressed/touch': 'dragging/measured^touch~snap!lost | {"source":{"kind":"touch"}} | []',
		'pointer-left': 'dragging/measured~snap!lost | {} | []',
		'track-pressed':
			'dragging/measured~snap?awaiting | {"startPointer":160,"startScroll":{"kind":"awaiting-report"},"capture":{"kind":"requested"}} | [{"type":"release-pointer","thumb":"ty","pointerId":1},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'dragging/measured~snap!lost | {} | []',
		'track-pressed/on-thumb': 'dragging/measured~snap!lost | {} | []',
		'track-pressed/no-thumb': 'dragging/measured~snap!lost | {} | []',
		'track-pressed/full-track': 'dragging/measured~snap!lost | {} | []',
		'thumb-pressed':
			'dragging/measured~snap | {"pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0},"capture":{"kind":"requested"}} | [{"type":"release-pointer","thumb":"ty","pointerId":1},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'dragging/measured~snap!lost | {} | []',
		'thumb-moved':
			'dragging/measured~snap!lost | {} | [{"type":"measure-drag","pointer":{"pointerId":1,"button":0,"buttons":1,"clientX":100,"clientY":160},"source":"move"}]',
		'thumb-moved/released':
			'idle/measured | {"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"}]',
		'thumb-moved/other-pointer': 'dragging/measured~snap!lost | {} | []',
		'drag-measured':
			'dragging/measured~snap*scrolling!lost | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":900,"report":false},{"type":"prevent-default","source":"move"},{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'drag-measured/other-pointer': 'dragging/measured~snap!lost | {} | []',
		'drag-measured/no-viewport': 'dragging/measured~snap!lost | {} | []',
		'capture-gained': 'dragging/measured~snap!held | {"capture":{"kind":"held"}} | []',
		'capture-gained/other-pointer': 'dragging/measured~snap!lost | {} | []',
		'capture-gained/other-thumb': 'dragging/measured~snap!lost | {} | []',
		'capture-lost': 'dragging/measured~snap!lost | {} | []',
		'capture-lost/other-pointer': 'dragging/measured~snap!lost | {} | []',
		'capture-lost/other-thumb': 'dragging/measured~snap!lost | {} | []',
		'capture-read/held': 'dragging/measured~snap!held | {"capture":{"kind":"held"}} | []',
		'capture-read/not-held': 'dragging/measured~snap!lost | {} | []',
		'capture-read/other-pointer': 'dragging/measured~snap!lost | {} | []',
		'capture-read/other-thumb': 'dragging/measured~snap!lost | {} | []',
		'pointer-released': 'idle/measured | {"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"}]',
		'pointer-released/other': 'dragging/measured~snap!lost | {} | []',
		'pointer-cancelled': 'idle/measured | {"kind":"idle"} | [{"type":"set-snap","viewport":"v","value":"y mandatory"}]',
		'pointer-cancelled/other': 'dragging/measured~snap!lost | {} | []',
		'scrollbar-wheeled':
			'dragging/measured~snap!lost | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'dragging/measured~snap!lost | {} | []',
		'scrollbar-wheeled/zoom': 'dragging/measured~snap!lost | {} | []',
		'scrollbar-wheeled/zero': 'dragging/measured~snap!lost | {} | []',
		'scrollbar-mouse-pressed': 'dragging/measured~snap!lost | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling': 'dragging/measured~snap!lost | {} | []',
		'wait-ended/scroll-end': 'dragging/measured~snap!lost | {} | []',
		'wait-ended/animations-delay':
			'dragging/measured~snap!lost | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'dragging/measured~snap!lost | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'dragging/measured~snap!lost | {} | []',
		'wait-ended/stale': 'dragging/measured~snap!lost | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'dragging/measured^touch!none': {
		'part-attached/viewport':
			'dragging/measured^touch!none | {"parts":{"viewport":"w","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-attached/corner':
			'dragging/measured^touch!none | {"parts":{"viewport":"v","corner":"d","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'part-detached/viewport':
			'dragging/measured^touch!none | {"parts":{"viewport":null,"corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'part-detached/other': 'dragging/measured^touch!none | {} | []',
		'scrollbar-attached': 'dragging/measured^touch!none | {} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-attached/keep-mounted':
			'dragging/measured^touch!none | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":true},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed':
			'dragging/measured^touch!none | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sy","keepMounted":true},"vertical":null},"thumbs":{"horizontal":{"part":"ty","scrollbar":"sy"},"vertical":null}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/same':
			'dragging/measured^touch!none | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":true}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'scrollbar-changed/unknown': 'dragging/measured^touch!none | {} | []',
		'scrollbar-detached':
			'dragging/measured^touch!none | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":null},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"ty","scrollbar":"sy"}}}} | []',
		'scrollbar-detached/unknown': 'dragging/measured^touch!none | {} | []',
		'thumb-attached':
			'dragging/measured^touch!none | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":{"part":"tz","scrollbar":"sy"}}}} | [{"type":"measure","timing":"after-render"}]',
		'thumb-detached':
			'dragging/measured^touch!none | {"parts":{"viewport":"v","corner":"c","scrollbars":{"horizontal":{"part":"sx","keepMounted":false},"vertical":{"part":"sy","keepMounted":false}},"thumbs":{"horizontal":{"part":"tx","scrollbar":"sx"},"vertical":null}}} | []',
		'thumb-detached/unknown': 'dragging/measured^touch!none | {} | []',
		measured:
			'dragging/measured#corner^touch!none | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":400,"xEnd":400,"yStart":400,"yEnd":400},"placements":{"horizontal":{"kind":"placed","translate":81,"shrunk":null},"vertical":{"kind":"placed","translate":81,"shrunk":null}}} | []',
		'measured/empty': 'dragging/measured^touch!none | {} | []',
		'measured/fits':
			'dragging/measured^touch!none | {"hidden":{"horizontal":true,"vertical":true},"thumbSize":{"width":16,"height":16},"overflow":{"kind":"set","xStart":0,"xEnd":0,"yStart":0,"yEnd":0}} | [{"type":"measure","timing":"after-render"}]',
		'measured/no-viewport': 'dragging/measured^touch!none | {} | []',
		'measured/unrendered': 'dragging/measured^touch!none | {} | []',
		scrolled:
			'dragging/measured#corner^touch*scrolling@pending!none | {"corner":{"kind":"sized","width":10,"height":10},"overflow":{"kind":"set","xStart":0,"xEnd":800,"yStart":10,"yEnd":790},"placements":{"horizontal":{"kind":"placed","translate":0,"shrunk":null},"vertical":{"kind":"placed","translate":2.025,"shrunk":null}},"position":{"x":0,"y":10},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"scrollEnd":{"kind":"pending","wait":{"kind":"scroll-end","timer":2}},"timers":2} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500},{"type":"start-timer","wait":{"kind":"scroll-end","timer":2},"delay":100}]',
		'scrolled/no-viewport': 'dragging/measured^touch!none | {} | []',
		'scrolled/unrendered': 'dragging/measured^touch!none | {} | []',
		'gesture-scrolled':
			'dragging/measured^touch*scrolling!none | {"position":{"x":0,"y":50},"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'gesture-scrolled/same': 'dragging/measured^touch!none | {} | []',
		'viewport-mounted':
			'dragging/measured^touch!none | {} | [{"type":"probe-hover","viewport":"v"},{"type":"start-timer","wait":{"kind":"animations-delay","viewport":"v"},"delay":0}]',
		'viewport-mounted/replaced-viewport': 'dragging/measured^touch!none | {} | []',
		'hover-probed': 'dragging/measured^touch!none | {"hovering":true} | []',
		'hover-probed/not-hovered': 'dragging/measured^touch!none | {} | []',
		'hover-probed/replaced-viewport': 'dragging/measured^touch!none | {} | []',
		'viewport-interacted': 'dragging/measured+user^touch!none | {"source":{"kind":"touch-user"}} | []',
		'pointer-moved': 'dragging/measured!none | {"hovering":true,"source":{"kind":"programmatic"}} | []',
		'pointer-moved/outside': 'dragging/measured!none | {"source":{"kind":"programmatic"}} | []',
		'pointer-moved/touch': 'dragging/measured^touch!none | {} | []',
		'pointer-pressed': 'dragging/measured!none | {"source":{"kind":"programmatic"}} | []',
		'pointer-pressed/touch': 'dragging/measured^touch!none | {} | []',
		'pointer-left': 'dragging/measured^touch!none | {} | []',
		'track-pressed':
			'dragging/measured^touch~snap?awaiting | {"startPointer":160,"startScroll":{"kind":"awaiting-report"},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":700,"report":true},{"type":"capture-pointer","thumb":"ty","pointerId":1}]',
		'track-pressed/secondary': 'dragging/measured^touch!none | {} | []',
		'track-pressed/on-thumb': 'dragging/measured^touch!none | {} | []',
		'track-pressed/no-thumb': 'dragging/measured^touch!none | {} | []',
		'track-pressed/full-track': 'dragging/measured^touch!none | {} | []',
		'thumb-pressed':
			'dragging/measured^touch~snap | {"pointerId":2,"orientation":"horizontal","startPointer":100,"startScroll":{"kind":"reported","scroll":0},"capture":{"kind":"requested"},"snap":{"kind":"suspended","saved":"y mandatory"}} | [{"type":"set-snap","viewport":"v","value":"none"},{"type":"capture-pointer","thumb":"tx","pointerId":2}]',
		'thumb-pressed/secondary': 'dragging/measured^touch!none | {} | []',
		'thumb-moved':
			'dragging/measured^touch!none | {} | [{"type":"measure-drag","pointer":{"pointerId":1,"button":0,"buttons":1,"clientX":100,"clientY":160},"source":"move"}]',
		'thumb-moved/released': 'idle/measured^touch | {"kind":"idle"} | []',
		'thumb-moved/other-pointer': 'dragging/measured^touch!none | {} | []',
		'drag-measured':
			'dragging/measured^touch*scrolling!none | {"activity":{"horizontal":{"kind":"still"},"vertical":{"kind":"scrolling","wait":{"kind":"scrolling","orientation":"vertical","timer":1}}},"timers":1} | [{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":900,"report":false},{"type":"prevent-default","source":"move"},{"type":"start-timer","wait":{"kind":"scrolling","orientation":"vertical","timer":1},"delay":500}]',
		'drag-measured/other-pointer': 'dragging/measured^touch!none | {} | []',
		'drag-measured/no-viewport': 'dragging/measured^touch!none | {} | []',
		'capture-gained': 'dragging/measured^touch!held | {"capture":{"kind":"held"}} | []',
		'capture-gained/other-pointer': 'dragging/measured^touch!none | {} | []',
		'capture-gained/other-thumb': 'dragging/measured^touch!none | {} | []',
		'capture-lost': 'dragging/measured^touch!lost | {"capture":{"kind":"lost"}} | []',
		'capture-lost/other-pointer': 'dragging/measured^touch!none | {} | []',
		'capture-lost/other-thumb': 'dragging/measured^touch!none | {} | []',
		'capture-read/held': 'dragging/measured^touch!held | {"capture":{"kind":"held"}} | []',
		'capture-read/not-held': 'dragging/measured^touch!lost | {"capture":{"kind":"lost"}} | []',
		'capture-read/other-pointer': 'dragging/measured^touch!none | {} | []',
		'capture-read/other-thumb': 'dragging/measured^touch!none | {} | []',
		'pointer-released': 'idle/measured^touch | {"kind":"idle"} | []',
		'pointer-released/other': 'dragging/measured^touch!none | {} | []',
		'pointer-cancelled': 'idle/measured^touch | {"kind":"idle"} | []',
		'pointer-cancelled/other': 'dragging/measured^touch!none | {} | []',
		'scrollbar-wheeled':
			'dragging/measured^touch!none | {} | [{"type":"prevent-default","source":"wheel"},{"type":"scroll-viewport","viewport":"v","orientation":"vertical","to":50,"report":true}]',
		'scrollbar-wheeled/edge': 'dragging/measured^touch!none | {} | []',
		'scrollbar-wheeled/zoom': 'dragging/measured^touch!none | {} | []',
		'scrollbar-wheeled/zero': 'dragging/measured^touch!none | {} | []',
		'scrollbar-mouse-pressed': 'dragging/measured^touch!none | {} | [{"type":"prevent-default","source":"mousedown"}]',
		'wait-ended/scrolling': 'dragging/measured^touch!none | {} | []',
		'wait-ended/scroll-end': 'dragging/measured^touch!none | {} | []',
		'wait-ended/animations-delay':
			'dragging/measured^touch!none | {} | [{"type":"await-animations","wait":{"kind":"animations","viewport":"v"}}]',
		'wait-ended/animations': 'dragging/measured^touch!none | {} | [{"type":"measure","timing":"now"}]',
		'wait-ended/animations-stale': 'dragging/measured^touch!none | {} | []',
		'wait-ended/stale': 'dragging/measured^touch!none | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'part-attached/viewport': 'destroyed | {} | []',
		'part-attached/corner': 'destroyed | {} | []',
		'part-detached/viewport': 'destroyed | {} | []',
		'part-detached/other': 'destroyed | {} | []',
		'scrollbar-attached': 'destroyed | {} | []',
		'scrollbar-attached/keep-mounted': 'destroyed | {} | []',
		'scrollbar-changed': 'destroyed | {} | []',
		'scrollbar-changed/same': 'destroyed | {} | []',
		'scrollbar-changed/unknown': 'destroyed | {} | []',
		'scrollbar-detached': 'destroyed | {} | []',
		'scrollbar-detached/unknown': 'destroyed | {} | []',
		'thumb-attached': 'destroyed | {} | []',
		'thumb-detached': 'destroyed | {} | []',
		'thumb-detached/unknown': 'destroyed | {} | []',
		measured: 'destroyed | {} | []',
		'measured/empty': 'destroyed | {} | []',
		'measured/fits': 'destroyed | {} | []',
		'measured/no-viewport': 'destroyed | {} | []',
		'measured/unrendered': 'destroyed | {} | []',
		scrolled: 'destroyed | {} | []',
		'scrolled/no-viewport': 'destroyed | {} | []',
		'scrolled/unrendered': 'destroyed | {} | []',
		'gesture-scrolled': 'destroyed | {} | []',
		'gesture-scrolled/same': 'destroyed | {} | []',
		'viewport-mounted': 'destroyed | {} | []',
		'viewport-mounted/replaced-viewport': 'destroyed | {} | []',
		'hover-probed': 'destroyed | {} | []',
		'hover-probed/not-hovered': 'destroyed | {} | []',
		'hover-probed/replaced-viewport': 'destroyed | {} | []',
		'viewport-interacted': 'destroyed | {} | []',
		'pointer-moved': 'destroyed | {} | []',
		'pointer-moved/outside': 'destroyed | {} | []',
		'pointer-moved/touch': 'destroyed | {} | []',
		'pointer-pressed': 'destroyed | {} | []',
		'pointer-pressed/touch': 'destroyed | {} | []',
		'pointer-left': 'destroyed | {} | []',
		'track-pressed': 'destroyed | {} | []',
		'track-pressed/secondary': 'destroyed | {} | []',
		'track-pressed/on-thumb': 'destroyed | {} | []',
		'track-pressed/no-thumb': 'destroyed | {} | []',
		'track-pressed/full-track': 'destroyed | {} | []',
		'thumb-pressed': 'destroyed | {} | []',
		'thumb-pressed/secondary': 'destroyed | {} | []',
		'thumb-moved': 'destroyed | {} | []',
		'thumb-moved/released': 'destroyed | {} | []',
		'thumb-moved/other-pointer': 'destroyed | {} | []',
		'drag-measured': 'destroyed | {} | []',
		'drag-measured/other-pointer': 'destroyed | {} | []',
		'drag-measured/no-viewport': 'destroyed | {} | []',
		'capture-gained': 'destroyed | {} | []',
		'capture-gained/other-pointer': 'destroyed | {} | []',
		'capture-gained/other-thumb': 'destroyed | {} | []',
		'capture-lost': 'destroyed | {} | []',
		'capture-lost/other-pointer': 'destroyed | {} | []',
		'capture-lost/other-thumb': 'destroyed | {} | []',
		'capture-read/held': 'destroyed | {} | []',
		'capture-read/not-held': 'destroyed | {} | []',
		'capture-read/other-pointer': 'destroyed | {} | []',
		'capture-read/other-thumb': 'destroyed | {} | []',
		'pointer-released': 'destroyed | {} | []',
		'pointer-released/other': 'destroyed | {} | []',
		'pointer-cancelled': 'destroyed | {} | []',
		'pointer-cancelled/other': 'destroyed | {} | []',
		'scrollbar-wheeled': 'destroyed | {} | []',
		'scrollbar-wheeled/edge': 'destroyed | {} | []',
		'scrollbar-wheeled/zoom': 'destroyed | {} | []',
		'scrollbar-wheeled/zero': 'destroyed | {} | []',
		'scrollbar-mouse-pressed': 'destroyed | {} | []',
		'wait-ended/scrolling': 'destroyed | {} | []',
		'wait-ended/scroll-end': 'destroyed | {} | []',
		'wait-ended/animations-delay': 'destroyed | {} | []',
		'wait-ended/animations': 'destroyed | {} | []',
		'wait-ended/animations-stale': 'destroyed | {} | []',
		'wait-ended/stale': 'destroyed | {} | []',
		destroyed: 'destroyed | {} | []',
	},
};

function declared(modelSource: string, union: string, discriminant: string): string[] {
	const start = modelSource.search(new RegExp(`export type ${union}\\b`));
	if (start === -1) throw new Error(`${union} is not declared in brn-scroll-area-model.ts`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

function kindOf(row: string): string {
	return row.split(/[/~+^*@?!#%-]/)[0] ?? row;
}

describe('scroll area transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let phaseKinds: string[] = [];
		let eventTypes: string[] = [];
		let waitKinds: string[] = [];
		const nested: Record<string, string[]> = {};
		const markers: Record<string, Record<string, string>> = {
			BrnScrollAreaActivity: { still: '', scrolling: '*scrolling' },
			BrnScrollAreaScrollEnd: { none: '', pending: '@pending' },
			BrnScrollAreaSnap: { kept: '', suspended: '~snap' },
			BrnScrollAreaScrollSource: SOURCE_MARKERS,
			BrnScrollAreaStartScroll: { reported: '', 'awaiting-report': '?awaiting' },
			BrnScrollAreaCapture: CAPTURE_MARKERS,
			BrnScrollAreaCornerSizing: CORNER_MARKERS,
			BrnScrollAreaThumbPlacement: PLACEMENT_MARKERS,
			BrnScrollAreaOverflow: OVERFLOW_MARKERS,
		};

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('scroll-area-next/src/lib/model/brn-scroll-area-model.ts');
			stateKinds = declared(source, 'BrnScrollAreaState', 'kind');
			phaseKinds = declared(source, 'BrnScrollAreaPhase', 'kind');
			eventTypes = declared(source, 'BrnScrollAreaEvent', 'type');
			waitKinds = declared(source, 'BrnScrollAreaWait', 'kind');
			for (const union of Object.keys(markers)) nested[union] = declared(source, union, 'kind');
			expect(stateKinds).toEqual(['destroyed']);
			expect(phaseKinds).toEqual(['dragging', 'idle']);
			expect(waitKinds).toEqual(['animations', 'animations-delay', 'scroll-end', 'scrolling']);
		});

		it('has a row for every state kind, both layouts, every variant of the nested unions and a touch pointer', () => {
			const rows = Object.keys(table);
			expect([...new Set(rows.map(kindOf))].sort()).toEqual([...phaseKinds, ...stateKinds].sort());
			expect(rows.some((row) => row.includes('/measured'))).toBe(true);
			expect(rows.some((row) => !row.includes('/measured') && row !== 'destroyed')).toBe(true);
			expect(rows.some((row) => row.includes('^touch'))).toBe(true);
			expect(rows.some((row) => row.includes(OVERSCROLL_MARKER))).toBe(true);
			for (const [union, variants] of Object.entries(markers)) {
				expect([union, nested[union]]).toEqual([union, Object.keys(variants).sort()]);
				for (const marker of Object.values(variants).filter((value) => value !== '')) {
					expect([union, rows.some((row) => row.includes(marker))]).toEqual([union, true]);
				}
			}
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type and every wait kind, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const wait of waitKinds) expect(Object.keys(columns)).toContain(`wait-ended/${wait}`);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

describe('scroll area model', () => {
	const initial: TestState = brnInitialScrollAreaState();

	test('starts unmeasured with both axes hidden, out of the tab order and still', () => {
		expect(brnScrollAreaFocusable(initial)).toBe(false);
		expect(brnScrollAreaAnyScrolling(initial)).toBe(false);
		expect(brnScrollAreaScrollbarRendered(initial, 'vertical')).toBe(false);
		expect(brnScrollAreaCornerRendered(initial)).toBe(false);
	});

	test('treats an offset within one pixel of an edge as that edge', () => {
		expect(brnScrollAreaNormalizedOffset(0.5, 800)).toBe(0);
		expect(brnScrollAreaNormalizedOffset(799.5, 800)).toBe(800);
		expect(brnScrollAreaNormalizedOffset(400, 800)).toBe(400);
		expect(brnScrollAreaNormalizedOffset(-20, 800)).toBe(0);
		expect(brnScrollAreaNormalizedOffset(10, 0)).toBe(0);
	});

	test('a programmatic scroll lays out but does not mark scrolling; a user scroll does until the timer ends', () => {
		const scroll = { type: 'scrolled', reading: rendered(measurement(viewport({ scrollTop: 10 }))) } as const;
		const programmatic = run(starts['idle/measured'], [scroll]);
		expect(brnScrollAreaAnyScrolling(programmatic)).toBe(false);
		const user = nextBrnScrollAreaState(
			run(starts['idle/measured'], [{ type: 'viewport-interacted' }]),
			scroll,
			context,
		);
		expect(brnScrollAreaAnyScrolling(user.state)).toBe(true);
		const ended = run(user.state, [
			{ type: 'wait-ended', wait: { kind: 'scrolling', orientation: 'vertical', timer: 1 } },
		]);
		expect(brnScrollAreaAnyScrolling(ended)).toBe(false);
	});

	test('a scroll end makes later scrolls programmatic again', () => {
		const user = run(starts['idle/measured'], [
			{ type: 'viewport-interacted' },
			{ type: 'scrolled', reading: rendered(measurement(viewport({ scrollTop: 10 }))) },
		]);
		expect(rowOf(user)).toBe('idle/measured#corner+user*scrolling@pending');
		const rested = run(user, [{ type: 'wait-ended', wait: { kind: 'scroll-end', timer: 2 } }]);
		expect(rowOf(rested)).toBe('idle/measured#corner*scrolling');
	});

	test('a touch pointer never changes hover, and the scroll of a touch pointer counts as a user scroll', () => {
		const touched = run(starts['idle/measured'], [{ type: 'pointer-pressed', pointerType: 'touch' }]);
		const scrolled = run(touched, [{ type: 'scrolled', reading: rendered(measurement(viewport({ scrollTop: 10 }))) }]);
		expect(brnScrollAreaAnyScrolling(scrolled)).toBe(true);
		expect(brnScrollAreaHovering(run(touched, [{ type: 'pointer-moved', pointerType: 'touch', inside: true }]))).toBe(
			false,
		);
	});

	test('a drag ends on a move without the primary button, and a second release is ignored', () => {
		const dragging = run(starts['idle/measured'], [
			{
				type: 'thumb-pressed',
				orientation: 'vertical',
				pointer: pointer(),
				measurement: measurement(),
			},
		]);
		const released = nextBrnScrollAreaState(
			dragging,
			{ type: 'thumb-moved', pointer: pointer({ buttons: 0 }), source: 'move' },
			context,
		);
		expect(rowOf(released.state)).toBe('idle/measured');
		expect(released.state).not.toHaveProperty('snap');
		expect(released.state).not.toHaveProperty('capture');
		expect(
			nextBrnScrollAreaState(released.state, { type: 'pointer-released', pointerId: 1 }, context).commands,
		).toEqual([]);
	});

	test('a pointer, hover or interaction event that changes nothing keeps the same state', () => {
		const state = starts['idle/measured'];
		const same: readonly TestEvent[] = [
			{ type: 'pointer-moved', pointerType: 'mouse', inside: false },
			{ type: 'pointer-pressed', pointerType: 'mouse' },
			{ type: 'pointer-left' },
			{ type: 'hover-probed', viewport: 'v', hovering: false },
		];
		for (const event of same) expect(nextBrnScrollAreaState(state, event, context).state).toBe(state);
		const user = run(state, [{ type: 'viewport-interacted' }]);
		expect(nextBrnScrollAreaState(user, { type: 'viewport-interacted' }, context).state).toBe(user);
	});

	test('a drag that starts with a track press starts from the scroll position the viewport reports', () => {
		const pressed = run(starts['idle/measured'], [
			{
				type: 'track-pressed',
				orientation: 'vertical',
				pointer: pointer(),
				onThumb: false,
				measurement: measurement(),
			},
			{ type: 'gesture-scrolled', position: { x: brnPx(0), y: brnPx(650) } },
		]);
		const moved = nextBrnScrollAreaState(
			pressed,
			{ type: 'drag-measured', pointer: pointer(), measurement: measurement(), source: 'move' },
			context,
		);
		expect(moved.commands[0]).toEqual({
			type: 'scroll-viewport',
			viewport: 'v',
			orientation: 'vertical',
			to: 650,
			report: false,
		});
	});
});
