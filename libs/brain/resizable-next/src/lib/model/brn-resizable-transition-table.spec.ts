import { brnPx } from '@spartan-ng/brain/core';
import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { brnCurrentLayout } from './brn-resizable-derived';
import { METRICS, offsetsOf } from './brn-resizable-harness.test';
import type { BrnResizableState } from './brn-resizable-model';
import { nextBrnResizableState } from './brn-resizable-steps';
import {
	type ColumnName,
	columns,
	context,
	outcomeOf,
	REGION,
	type Row,
	rowOf,
	starts,
} from './brn-resizable-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	unmeasured: {
		measured: 'unmeasured | ignored | {"groupSize":800} | [{"type":"read-layout","key":"spartan-resizable:g:a:b"}]',
		'measured/zero': 'unmeasured | ignored | {} | []',
		'measured/metrics':
			'unmeasured | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":20,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"groupSize":1000} | [{"type":"read-layout","key":"spartan-resizable:g:a:b"}]',
		'panel-announced': 'unmeasured/awaiting | ignored | {"membership":{"kind":"awaiting","panels":["c"]}} | []',
		'panel-announced/known': 'unmeasured | ignored | {} | []',
		'panel-added':
			'unmeasured | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | []',
		'panel-added/awaiting-others':
			'unmeasured/awaiting | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"membership":{"kind":"awaiting","panels":["d"]}} | []',
		'panel-removed': 'unmeasured | ignored | {"panels":{"order":["a"],"changed":{}}} | []',
		'panel-removed/awaiting-others': 'unmeasured/awaiting | ignored | {"panels":{"order":["a"],"changed":{}}} | []',
		'panel-removed/announced': 'unmeasured | ignored | {} | []',
		'panel-input-changed':
			'unmeasured | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"70%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | []',
		'layout-input-changed': 'unmeasured/pending | ignored | {"pendingInput":{"kind":"pending","value":[30,70]}} | []',
		'layout-input-changed/wrong-length':
			'unmeasured/pending | ignored | {"pendingInput":{"kind":"pending","value":[100]}} | []',
		'options-changed/orientation':
			'unmeasured | ignored | {"options":{"orientation":"vertical","disabled":false,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/disabled':
			'unmeasured | ignored | {"options":{"orientation":"horizontal","disabled":true,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/keyboard-step':
			'unmeasured | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":10,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/auto-save-id':
			'unmeasured | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":5,"autoSaveId":"other","defaultLayout":null}} | []',
		'options-changed/same': 'unmeasured | ignored | {} | []',
		'storage-changed': 'unmeasured | ignored | {} | []',
		'layout-loaded':
			'unmeasured | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"layout","layout":{"a":20,"b":80}}}]} | []',
		'layout-loaded/corrupt':
			'unmeasured | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"corrupt"}}]} | []',
		destroyed: 'destroyed | ignored | {"kind":"destroyed"} | []',
		'pointer-moved': 'unmeasured | ignored | {} | []',
		'pointer-moved/same-layout': 'unmeasured | ignored | {} | []',
		'pointer-moved/no-region': 'unmeasured | ignored | {} | []',
		'pointer-moved/other-pointer': 'unmeasured | ignored | {} | []',
		'pointer-left': 'unmeasured | ignored | {} | []',
		'pointer-pressed': 'unmeasured | ignored | {} | []',
		'pointer-pressed/secondary-button': 'unmeasured | ignored | {} | []',
		'pointer-pressed/inert-handle': 'unmeasured | ignored | {} | []',
		'pointer-pressed/no-region': 'unmeasured | ignored | {} | []',
		'pointer-pressed/other-pointer': 'unmeasured | ignored | {} | []',
		'pointer-released': 'unmeasured | ignored | {} | []',
		'pointer-released/no-region': 'unmeasured | ignored | {} | []',
		'pointer-released/other-pointer': 'unmeasured | ignored | {} | []',
		'pointer-cancelled': 'unmeasured | ignored | {} | []',
		'pointer-cancelled/other-pointer': 'unmeasured | ignored | {} | []',
		'pointer-capture-lost': 'unmeasured | ignored | {} | []',
		'pointer-capture-lost/other-pointer': 'unmeasured | ignored | {} | []',
		'key-pressed': 'unmeasured | ignored | {} | []',
		'key-pressed/rtl': 'unmeasured | ignored | {} | []',
		'key-pressed/inert-handle': 'unmeasured | ignored | {} | []',
		'cycle-key-pressed': 'unmeasured | consumed | {} | [{"type":"focus-handle","handle":"h2"}]',
		'cycle-key-pressed/disabled': 'unmeasured | ignored | {} | []',
		'handle-double-clicked': 'unmeasured | ignored | {} | []',
		'handle-double-clicked/default-size': 'unmeasured | ignored | {} | []',
		'program-layout': 'unmeasured | ignored | {} | []',
		'program-resize': 'unmeasured | ignored | {} | []',
		'program-resize/pixels': 'unmeasured | ignored | {} | []',
		'program-collapse': 'unmeasured | ignored | {} | []',
		'program-collapse/not-collapsible': 'unmeasured | ignored | {} | []',
		'program-expand': 'unmeasured | ignored | {} | []',
		'program-expand/expanded': 'unmeasured | ignored | {} | []',
	},
	'unmeasured/awaiting': {
		measured: 'unmeasured/awaiting | ignored | {"groupSize":800} | []',
		'measured/zero': 'unmeasured/awaiting | ignored | {} | []',
		'measured/metrics':
			'unmeasured/awaiting | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":20,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"groupSize":1000} | []',
		'panel-announced': 'unmeasured/awaiting | ignored | {} | []',
		'panel-announced/known': 'unmeasured/awaiting | ignored | {} | []',
		'panel-added':
			'unmeasured | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"membership":{"kind":"settled"}} | []',
		'panel-added/awaiting-others':
			'unmeasured/awaiting | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"membership":{"kind":"awaiting","panels":["d"]}} | []',
		'panel-removed': 'unmeasured/awaiting | ignored | {"panels":{"order":["a"],"changed":{}}} | []',
		'panel-removed/awaiting-others': 'unmeasured/awaiting | ignored | {"panels":{"order":["a"],"changed":{}}} | []',
		'panel-removed/announced': 'unmeasured | ignored | {"membership":{"kind":"settled"}} | []',
		'panel-input-changed':
			'unmeasured/awaiting | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"70%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | []',
		'layout-input-changed':
			'unmeasured/awaiting/pending | ignored | {"pendingInput":{"kind":"pending","value":[30,70]}} | []',
		'layout-input-changed/wrong-length':
			'unmeasured/awaiting/pending | ignored | {"pendingInput":{"kind":"pending","value":[100]}} | []',
		'options-changed/orientation':
			'unmeasured/awaiting | ignored | {"options":{"orientation":"vertical","disabled":false,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/disabled':
			'unmeasured/awaiting | ignored | {"options":{"orientation":"horizontal","disabled":true,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/keyboard-step':
			'unmeasured/awaiting | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":10,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/auto-save-id':
			'unmeasured/awaiting | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":5,"autoSaveId":"other","defaultLayout":null}} | []',
		'options-changed/same': 'unmeasured/awaiting | ignored | {} | []',
		'storage-changed': 'unmeasured/awaiting | ignored | {} | []',
		'layout-loaded':
			'unmeasured/awaiting | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"layout","layout":{"a":20,"b":80}}}]} | []',
		'layout-loaded/corrupt':
			'unmeasured/awaiting | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"corrupt"}}]} | []',
		destroyed: 'destroyed | ignored | {"kind":"destroyed"} | []',
		'pointer-moved': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-moved/same-layout': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-moved/no-region': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-moved/other-pointer': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-left': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-pressed': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-pressed/secondary-button': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-pressed/inert-handle': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-pressed/no-region': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-pressed/other-pointer': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-released': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-released/no-region': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-released/other-pointer': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-cancelled': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-cancelled/other-pointer': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-capture-lost': 'unmeasured/awaiting | ignored | {} | []',
		'pointer-capture-lost/other-pointer': 'unmeasured/awaiting | ignored | {} | []',
		'key-pressed': 'unmeasured/awaiting | ignored | {} | []',
		'key-pressed/rtl': 'unmeasured/awaiting | ignored | {} | []',
		'key-pressed/inert-handle': 'unmeasured/awaiting | ignored | {} | []',
		'cycle-key-pressed': 'unmeasured/awaiting | consumed | {} | [{"type":"focus-handle","handle":"h2"}]',
		'cycle-key-pressed/disabled': 'unmeasured/awaiting | ignored | {} | []',
		'handle-double-clicked': 'unmeasured/awaiting | ignored | {} | []',
		'handle-double-clicked/default-size': 'unmeasured/awaiting | ignored | {} | []',
		'program-layout': 'unmeasured/awaiting | ignored | {} | []',
		'program-resize': 'unmeasured/awaiting | ignored | {} | []',
		'program-resize/pixels': 'unmeasured/awaiting | ignored | {} | []',
		'program-collapse': 'unmeasured/awaiting | ignored | {} | []',
		'program-collapse/not-collapsible': 'unmeasured/awaiting | ignored | {} | []',
		'program-expand': 'unmeasured/awaiting | ignored | {} | []',
		'program-expand/expanded': 'unmeasured/awaiting | ignored | {} | []',
	},
	'resolved/idle': {
		measured: 'resolved/idle | ignored | {"groupSize":800} | []',
		'measured/zero': 'resolved/idle | ignored | {"groupSize":0} | []',
		'measured/metrics':
			'resolved/idle | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":20,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | []',
		'panel-announced': 'resolved/idle/awaiting | ignored | {"membership":{"kind":"awaiting","panels":["c"]}} | []',
		'panel-announced/known': 'resolved/idle | ignored | {} | []',
		'panel-added':
			'resolved/idle | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | [{"type":"read-layout","key":"spartan-resizable:g:a:b:c"}]',
		'panel-added/awaiting-others':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"membership":{"kind":"awaiting","panels":["d"]}} | []',
		'panel-removed':
			'resolved/idle | ignored | {"panels":{"order":["a"],"changed":{}}} | [{"type":"read-layout","key":"spartan-resizable:g:a"}]',
		'panel-removed/awaiting-others': 'resolved/idle/awaiting | ignored | {"panels":{"order":["a"],"changed":{}}} | []',
		'panel-removed/announced': 'resolved/idle | ignored | {} | []',
		'panel-input-changed':
			'resolved/idle | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"70%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"layout":{"kind":"resolved","layout":{"a":70,"b":30},"interaction":{"kind":"idle"}}} | [{"type":"report-layout","values":[70,30]},{"type":"complete-layout","values":[70,30]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":70,"b":30}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}}]',
		'layout-input-changed':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'layout-input-changed/wrong-length':
			'resolved/idle/pending | ignored | {"pendingInput":{"kind":"pending","value":[100]}} | []',
		'options-changed/orientation':
			'resolved/idle | ignored | {"options":{"orientation":"vertical","disabled":false,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/disabled':
			'resolved/idle | ignored | {"options":{"orientation":"horizontal","disabled":true,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/keyboard-step':
			'resolved/idle | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":10,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/auto-save-id':
			'resolved/idle | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":5,"autoSaveId":"other","defaultLayout":null}} | []',
		'options-changed/same': 'resolved/idle | ignored | {} | []',
		'storage-changed': 'resolved/idle | ignored | {"reads":[]} | []',
		'layout-loaded':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":20,"b":80},"interaction":{"kind":"idle"}},"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"layout","layout":{"a":20,"b":80}}}]} | [{"type":"report-layout","values":[20,80]},{"type":"complete-layout","values":[20,80]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":20,"b":80}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":20,"inPixels":200},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":80,"inPixels":800},"previous":{"asPercentage":50,"inPixels":500}}]',
		'layout-loaded/corrupt':
			'resolved/idle | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"corrupt"}}]} | []',
		destroyed: 'destroyed | ignored | {"kind":"destroyed"} | []',
		'pointer-moved':
			'resolved/hovering | ignored | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}}} | []',
		'pointer-moved/same-layout':
			'resolved/hovering | ignored | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}}} | []',
		'pointer-moved/no-region': 'resolved/idle | ignored | {} | []',
		'pointer-moved/other-pointer':
			'resolved/hovering | ignored | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}}} | []',
		'pointer-left': 'resolved/idle | ignored | {} | []',
		'pointer-pressed':
			'resolved/dragging | consumed | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}}} | [{"type":"capture-pointer","pointerId":1},{"type":"focus-handle","handle":"h"},{"type":"drag-started"}]',
		'pointer-pressed/secondary-button': 'resolved/idle | ignored | {} | []',
		'pointer-pressed/inert-handle': 'resolved/idle | ignored | {} | []',
		'pointer-pressed/no-region': 'resolved/idle | ignored | {} | []',
		'pointer-pressed/other-pointer':
			'resolved/dragging | consumed | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":2,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}}} | [{"type":"capture-pointer","pointerId":2},{"type":"focus-handle","handle":"h"},{"type":"drag-started"}]',
		'pointer-released': 'resolved/idle | ignored | {} | []',
		'pointer-released/no-region': 'resolved/idle | ignored | {} | []',
		'pointer-released/other-pointer': 'resolved/idle | ignored | {} | []',
		'pointer-cancelled': 'resolved/idle | ignored | {} | []',
		'pointer-cancelled/other-pointer': 'resolved/idle | ignored | {} | []',
		'pointer-capture-lost': 'resolved/idle | ignored | {} | []',
		'pointer-capture-lost/other-pointer': 'resolved/idle | ignored | {} | []',
		'key-pressed':
			'resolved/idle | consumed | {"layout":{"kind":"resolved","layout":{"a":55,"b":45},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":55,"b":45}}]} | [{"type":"report-layout","values":[55,45]},{"type":"complete-layout","values":[55,45]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":55,"b":45}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":55,"inPixels":550},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":45,"inPixels":450},"previous":{"asPercentage":50,"inPixels":500}}]',
		'key-pressed/rtl':
			'resolved/idle | consumed | {"layout":{"kind":"resolved","layout":{"a":45,"b":55},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":45,"b":55}}]} | [{"type":"report-layout","values":[45,55]},{"type":"complete-layout","values":[45,55]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":45,"b":55}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":45,"inPixels":450},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":55,"inPixels":550},"previous":{"asPercentage":50,"inPixels":500}}]',
		'key-pressed/inert-handle': 'resolved/idle | ignored | {} | []',
		'cycle-key-pressed': 'resolved/idle | consumed | {} | [{"type":"focus-handle","handle":"h2"}]',
		'cycle-key-pressed/disabled': 'resolved/idle | ignored | {} | []',
		'handle-double-clicked': 'resolved/idle | ignored | {} | []',
		'handle-double-clicked/default-size':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-layout':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":25,"b":75},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":25,"b":75}}]} | [{"type":"report-layout","values":[25,75]},{"type":"complete-layout","values":[25,75]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":25,"b":75}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":25,"inPixels":250},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":75,"inPixels":750},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-resize':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":70,"b":30},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":70,"b":30}}]} | [{"type":"report-layout","values":[70,30]},{"type":"complete-layout","values":[70,30]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":70,"b":30}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-resize/pixels':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-collapse':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":100,"b":0},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":100,"b":0}}],"expanded":{"b":50}} | [{"type":"report-layout","values":[100,0]},{"type":"complete-layout","values":[100,0]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":100,"b":0}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":100,"inPixels":1000},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":0,"inPixels":0},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-collapse/not-collapsible': 'resolved/idle | ignored | {} | []',
		'program-expand':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":60,"b":40}}]} | [{"type":"report-layout","values":[60,40]},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":60,"inPixels":600},"previous":{"asPercentage":100,"inPixels":1000}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":40,"inPixels":400},"previous":{"asPercentage":0,"inPixels":0}}]',
		'program-expand/expanded': 'resolved/idle | ignored | {} | []',
	},
	'resolved/idle/awaiting': {
		measured: 'resolved/idle/awaiting | ignored | {"groupSize":800} | []',
		'measured/zero': 'resolved/idle/awaiting | ignored | {"groupSize":0} | []',
		'measured/metrics':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":20,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | []',
		'panel-announced': 'resolved/idle/awaiting | ignored | {} | []',
		'panel-announced/known': 'resolved/idle/awaiting | ignored | {} | []',
		'panel-added':
			'resolved/idle | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"membership":{"kind":"settled"}} | [{"type":"read-layout","key":"spartan-resizable:g:a:b:c"}]',
		'panel-added/awaiting-others':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"membership":{"kind":"awaiting","panels":["d"]}} | []',
		'panel-removed': 'resolved/idle/awaiting | ignored | {"panels":{"order":["a"],"changed":{}}} | []',
		'panel-removed/awaiting-others': 'resolved/idle/awaiting | ignored | {"panels":{"order":["a"],"changed":{}}} | []',
		'panel-removed/announced': 'resolved/idle | ignored | {"membership":{"kind":"settled"}} | []',
		'panel-input-changed':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"70%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | []',
		'layout-input-changed':
			'resolved/idle/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'layout-input-changed/wrong-length':
			'resolved/idle/awaiting/pending | ignored | {"pendingInput":{"kind":"pending","value":[100]}} | []',
		'options-changed/orientation':
			'resolved/idle/awaiting | ignored | {"options":{"orientation":"vertical","disabled":false,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/disabled':
			'resolved/idle/awaiting | ignored | {"options":{"orientation":"horizontal","disabled":true,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/keyboard-step':
			'resolved/idle/awaiting | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":10,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/auto-save-id':
			'resolved/idle/awaiting | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":5,"autoSaveId":"other","defaultLayout":null}} | []',
		'options-changed/same': 'resolved/idle/awaiting | ignored | {} | []',
		'storage-changed': 'resolved/idle/awaiting | ignored | {"reads":[]} | []',
		'layout-loaded':
			'resolved/idle/awaiting | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"layout","layout":{"a":20,"b":80}}}]} | []',
		'layout-loaded/corrupt':
			'resolved/idle/awaiting | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"corrupt"}}]} | []',
		destroyed: 'destroyed | ignored | {"kind":"destroyed"} | []',
		'pointer-moved':
			'resolved/hovering/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}}} | []',
		'pointer-moved/same-layout':
			'resolved/hovering/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}}} | []',
		'pointer-moved/no-region': 'resolved/idle/awaiting | ignored | {} | []',
		'pointer-moved/other-pointer':
			'resolved/hovering/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}}} | []',
		'pointer-left': 'resolved/idle/awaiting | ignored | {} | []',
		'pointer-pressed':
			'resolved/dragging/awaiting | consumed | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}}} | [{"type":"capture-pointer","pointerId":1},{"type":"focus-handle","handle":"h"},{"type":"drag-started"}]',
		'pointer-pressed/secondary-button': 'resolved/idle/awaiting | ignored | {} | []',
		'pointer-pressed/inert-handle': 'resolved/idle/awaiting | ignored | {} | []',
		'pointer-pressed/no-region': 'resolved/idle/awaiting | ignored | {} | []',
		'pointer-pressed/other-pointer':
			'resolved/dragging/awaiting | consumed | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":2,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}}} | [{"type":"capture-pointer","pointerId":2},{"type":"focus-handle","handle":"h"},{"type":"drag-started"}]',
		'pointer-released': 'resolved/idle/awaiting | ignored | {} | []',
		'pointer-released/no-region': 'resolved/idle/awaiting | ignored | {} | []',
		'pointer-released/other-pointer': 'resolved/idle/awaiting | ignored | {} | []',
		'pointer-cancelled': 'resolved/idle/awaiting | ignored | {} | []',
		'pointer-cancelled/other-pointer': 'resolved/idle/awaiting | ignored | {} | []',
		'pointer-capture-lost': 'resolved/idle/awaiting | ignored | {} | []',
		'pointer-capture-lost/other-pointer': 'resolved/idle/awaiting | ignored | {} | []',
		'key-pressed':
			'resolved/idle/awaiting | consumed | {"layout":{"kind":"resolved","layout":{"a":55,"b":45},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":55,"b":45}}]} | [{"type":"report-layout","values":[55,45]},{"type":"complete-layout","values":[55,45]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":55,"b":45}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":55,"inPixels":550},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":45,"inPixels":450},"previous":{"asPercentage":50,"inPixels":500}}]',
		'key-pressed/rtl':
			'resolved/idle/awaiting | consumed | {"layout":{"kind":"resolved","layout":{"a":45,"b":55},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":45,"b":55}}]} | [{"type":"report-layout","values":[45,55]},{"type":"complete-layout","values":[45,55]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":45,"b":55}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":45,"inPixels":450},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":55,"inPixels":550},"previous":{"asPercentage":50,"inPixels":500}}]',
		'key-pressed/inert-handle': 'resolved/idle/awaiting | ignored | {} | []',
		'cycle-key-pressed': 'resolved/idle/awaiting | consumed | {} | [{"type":"focus-handle","handle":"h2"}]',
		'cycle-key-pressed/disabled': 'resolved/idle/awaiting | ignored | {} | []',
		'handle-double-clicked': 'resolved/idle/awaiting | ignored | {} | []',
		'handle-double-clicked/default-size':
			'resolved/idle/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-layout':
			'resolved/idle/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":25,"b":75},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":25,"b":75}}]} | [{"type":"report-layout","values":[25,75]},{"type":"complete-layout","values":[25,75]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":25,"b":75}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":25,"inPixels":250},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":75,"inPixels":750},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-resize':
			'resolved/idle/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":70,"b":30},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":70,"b":30}}]} | [{"type":"report-layout","values":[70,30]},{"type":"complete-layout","values":[70,30]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":70,"b":30}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-resize/pixels':
			'resolved/idle/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-collapse':
			'resolved/idle/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":100,"b":0},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":100,"b":0}}],"expanded":{"b":50}} | [{"type":"report-layout","values":[100,0]},{"type":"complete-layout","values":[100,0]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":100,"b":0}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":100,"inPixels":1000},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":0,"inPixels":0},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-collapse/not-collapsible': 'resolved/idle/awaiting | ignored | {} | []',
		'program-expand':
			'resolved/idle/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":60,"b":40}}]} | [{"type":"report-layout","values":[60,40]},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":60,"inPixels":600},"previous":{"asPercentage":100,"inPixels":1000}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":40,"inPixels":400},"previous":{"asPercentage":0,"inPixels":0}}]',
		'program-expand/expanded': 'resolved/idle/awaiting | ignored | {} | []',
	},
	'resolved/idle/pending': {
		measured: 'resolved/idle/pending | ignored | {"groupSize":800} | []',
		'measured/zero': 'resolved/idle/pending | ignored | {"groupSize":0} | []',
		'measured/metrics':
			'resolved/idle/pending | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":20,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | []',
		'panel-announced':
			'resolved/idle/awaiting/pending | ignored | {"membership":{"kind":"awaiting","panels":["c"]}} | []',
		'panel-announced/known': 'resolved/idle/pending | ignored | {} | []',
		'panel-added':
			'resolved/idle/pending | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | [{"type":"read-layout","key":"spartan-resizable:g:a:b:c"}]',
		'panel-added/awaiting-others':
			'resolved/idle/awaiting/pending | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"membership":{"kind":"awaiting","panels":["d"]}} | []',
		'panel-removed':
			'resolved/idle/pending | ignored | {"panels":{"order":["a"],"changed":{}}} | [{"type":"read-layout","key":"spartan-resizable:g:a"}]',
		'panel-removed/awaiting-others':
			'resolved/idle/awaiting/pending | ignored | {"panels":{"order":["a"],"changed":{}}} | []',
		'panel-removed/announced': 'resolved/idle/pending | ignored | {} | []',
		'panel-input-changed':
			'resolved/idle/pending | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"70%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"layout":{"kind":"resolved","layout":{"a":70,"b":30},"interaction":{"kind":"idle"}}} | [{"type":"report-layout","values":[70,30]},{"type":"complete-layout","values":[70,30]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":70,"b":30}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}}]',
		'layout-input-changed':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"idle"}},"pendingInput":{"kind":"none"},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'layout-input-changed/wrong-length':
			'resolved/idle/pending | ignored | {"pendingInput":{"kind":"pending","value":[100]}} | []',
		'options-changed/orientation':
			'resolved/idle/pending | ignored | {"options":{"orientation":"vertical","disabled":false,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/disabled':
			'resolved/idle/pending | ignored | {"options":{"orientation":"horizontal","disabled":true,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/keyboard-step':
			'resolved/idle/pending | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":10,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/auto-save-id':
			'resolved/idle/pending | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":5,"autoSaveId":"other","defaultLayout":null}} | []',
		'options-changed/same': 'resolved/idle/pending | ignored | {} | []',
		'storage-changed': 'resolved/idle/pending | ignored | {"reads":[]} | []',
		'layout-loaded':
			'resolved/idle/pending | ignored | {"layout":{"kind":"resolved","layout":{"a":20,"b":80},"interaction":{"kind":"idle"}},"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"layout","layout":{"a":20,"b":80}}}]} | [{"type":"report-layout","values":[20,80]},{"type":"complete-layout","values":[20,80]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":20,"b":80}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":20,"inPixels":200},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":80,"inPixels":800},"previous":{"asPercentage":50,"inPixels":500}}]',
		'layout-loaded/corrupt':
			'resolved/idle/pending | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"corrupt"}}]} | []',
		destroyed: 'destroyed | ignored | {"kind":"destroyed"} | []',
		'pointer-moved':
			'resolved/hovering/pending | ignored | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}}} | []',
		'pointer-moved/same-layout':
			'resolved/hovering/pending | ignored | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}}} | []',
		'pointer-moved/no-region': 'resolved/idle/pending | ignored | {} | []',
		'pointer-moved/other-pointer':
			'resolved/hovering/pending | ignored | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}}} | []',
		'pointer-left': 'resolved/idle/pending | ignored | {} | []',
		'pointer-pressed':
			'resolved/dragging/pending | consumed | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}}} | [{"type":"capture-pointer","pointerId":1},{"type":"focus-handle","handle":"h"},{"type":"drag-started"}]',
		'pointer-pressed/secondary-button': 'resolved/idle/pending | ignored | {} | []',
		'pointer-pressed/inert-handle': 'resolved/idle/pending | ignored | {} | []',
		'pointer-pressed/no-region': 'resolved/idle/pending | ignored | {} | []',
		'pointer-pressed/other-pointer':
			'resolved/dragging/pending | consumed | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":2,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}}} | [{"type":"capture-pointer","pointerId":2},{"type":"focus-handle","handle":"h"},{"type":"drag-started"}]',
		'pointer-released': 'resolved/idle/pending | ignored | {} | []',
		'pointer-released/no-region': 'resolved/idle/pending | ignored | {} | []',
		'pointer-released/other-pointer': 'resolved/idle/pending | ignored | {} | []',
		'pointer-cancelled': 'resolved/idle/pending | ignored | {} | []',
		'pointer-cancelled/other-pointer': 'resolved/idle/pending | ignored | {} | []',
		'pointer-capture-lost': 'resolved/idle/pending | ignored | {} | []',
		'pointer-capture-lost/other-pointer': 'resolved/idle/pending | ignored | {} | []',
		'key-pressed':
			'resolved/idle/pending | consumed | {"layout":{"kind":"resolved","layout":{"a":55,"b":45},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":55,"b":45}}]} | [{"type":"report-layout","values":[55,45]},{"type":"complete-layout","values":[55,45]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":55,"b":45}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":55,"inPixels":550},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":45,"inPixels":450},"previous":{"asPercentage":50,"inPixels":500}}]',
		'key-pressed/rtl':
			'resolved/idle/pending | consumed | {"layout":{"kind":"resolved","layout":{"a":45,"b":55},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":45,"b":55}}]} | [{"type":"report-layout","values":[45,55]},{"type":"complete-layout","values":[45,55]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":45,"b":55}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":45,"inPixels":450},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":55,"inPixels":550},"previous":{"asPercentage":50,"inPixels":500}}]',
		'key-pressed/inert-handle': 'resolved/idle/pending | ignored | {} | []',
		'cycle-key-pressed': 'resolved/idle/pending | consumed | {} | [{"type":"focus-handle","handle":"h2"}]',
		'cycle-key-pressed/disabled': 'resolved/idle/pending | ignored | {} | []',
		'handle-double-clicked': 'resolved/idle/pending | ignored | {} | []',
		'handle-double-clicked/default-size':
			'resolved/idle/pending | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-layout':
			'resolved/idle/pending | ignored | {"layout":{"kind":"resolved","layout":{"a":25,"b":75},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":25,"b":75}}]} | [{"type":"report-layout","values":[25,75]},{"type":"complete-layout","values":[25,75]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":25,"b":75}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":25,"inPixels":250},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":75,"inPixels":750},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-resize':
			'resolved/idle/pending | ignored | {"layout":{"kind":"resolved","layout":{"a":70,"b":30},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":70,"b":30}}]} | [{"type":"report-layout","values":[70,30]},{"type":"complete-layout","values":[70,30]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":70,"b":30}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-resize/pixels':
			'resolved/idle/pending | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-collapse':
			'resolved/idle/pending | ignored | {"layout":{"kind":"resolved","layout":{"a":100,"b":0},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":100,"b":0}}],"expanded":{"b":50}} | [{"type":"report-layout","values":[100,0]},{"type":"complete-layout","values":[100,0]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":100,"b":0}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":100,"inPixels":1000},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":0,"inPixels":0},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-collapse/not-collapsible': 'resolved/idle/pending | ignored | {} | []',
		'program-expand':
			'resolved/idle/pending | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}},"layouts":[{"key":"a,b","layout":{"a":60,"b":40}}]} | [{"type":"report-layout","values":[60,40]},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":60,"inPixels":600},"previous":{"asPercentage":100,"inPixels":1000}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":40,"inPixels":400},"previous":{"asPercentage":0,"inPixels":0}}]',
		'program-expand/expanded': 'resolved/idle/pending | ignored | {} | []',
	},
	'resolved/hovering': {
		measured: 'resolved/hovering | ignored | {"groupSize":800} | []',
		'measured/zero': 'resolved/hovering | ignored | {"groupSize":0} | []',
		'measured/metrics':
			'resolved/hovering | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":20,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | []',
		'panel-announced': 'resolved/hovering/awaiting | ignored | {"membership":{"kind":"awaiting","panels":["c"]}} | []',
		'panel-announced/known': 'resolved/hovering | ignored | {} | []',
		'panel-added':
			'resolved/idle | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"idle"}}} | [{"type":"read-layout","key":"spartan-resizable:g:a:b:c"}]',
		'panel-added/awaiting-others':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"membership":{"kind":"awaiting","panels":["d"]},"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"idle"}}} | []',
		'panel-removed':
			'resolved/idle | ignored | {"panels":{"order":["a"],"changed":{}},"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"idle"}}} | [{"type":"read-layout","key":"spartan-resizable:g:a"}]',
		'panel-removed/awaiting-others':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a"],"changed":{}},"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"idle"}}} | []',
		'panel-removed/announced': 'resolved/hovering | ignored | {} | []',
		'panel-input-changed':
			'resolved/hovering | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"70%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"layout":{"kind":"resolved","layout":{"a":70,"b":30},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}}} | [{"type":"report-layout","values":[70,30]},{"type":"complete-layout","values":[70,30]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":70,"b":30}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}}]',
		'layout-input-changed':
			'resolved/hovering | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'layout-input-changed/wrong-length':
			'resolved/hovering/pending | ignored | {"pendingInput":{"kind":"pending","value":[100]}} | []',
		'options-changed/orientation':
			'resolved/hovering | ignored | {"options":{"orientation":"vertical","disabled":false,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/disabled':
			'resolved/hovering | ignored | {"options":{"orientation":"horizontal","disabled":true,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/keyboard-step':
			'resolved/hovering | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":10,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/auto-save-id':
			'resolved/hovering | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":5,"autoSaveId":"other","defaultLayout":null}} | []',
		'options-changed/same': 'resolved/hovering | ignored | {} | []',
		'storage-changed': 'resolved/hovering | ignored | {"reads":[]} | []',
		'layout-loaded':
			'resolved/hovering | ignored | {"layout":{"kind":"resolved","layout":{"a":20,"b":80},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"layout","layout":{"a":20,"b":80}}}]} | [{"type":"report-layout","values":[20,80]},{"type":"complete-layout","values":[20,80]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":20,"b":80}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":20,"inPixels":200},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":80,"inPixels":800},"previous":{"asPercentage":50,"inPixels":500}}]',
		'layout-loaded/corrupt':
			'resolved/hovering | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"corrupt"}}]} | []',
		destroyed: 'destroyed | ignored | {"kind":"destroyed"} | []',
		'pointer-moved': 'resolved/hovering | ignored | {} | []',
		'pointer-moved/same-layout': 'resolved/hovering | ignored | {} | []',
		'pointer-moved/no-region':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"idle"}}} | []',
		'pointer-moved/other-pointer': 'resolved/hovering | ignored | {} | []',
		'pointer-left':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"idle"}}} | []',
		'pointer-pressed':
			'resolved/dragging | consumed | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}}} | [{"type":"capture-pointer","pointerId":1},{"type":"focus-handle","handle":"h"},{"type":"drag-started"}]',
		'pointer-pressed/secondary-button': 'resolved/hovering | ignored | {} | []',
		'pointer-pressed/inert-handle': 'resolved/hovering | ignored | {} | []',
		'pointer-pressed/no-region': 'resolved/hovering | ignored | {} | []',
		'pointer-pressed/other-pointer':
			'resolved/dragging | consumed | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":2,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}}} | [{"type":"capture-pointer","pointerId":2},{"type":"focus-handle","handle":"h"},{"type":"drag-started"}]',
		'pointer-released': 'resolved/hovering | ignored | {} | []',
		'pointer-released/no-region': 'resolved/hovering | ignored | {} | []',
		'pointer-released/other-pointer': 'resolved/hovering | ignored | {} | []',
		'pointer-cancelled': 'resolved/hovering | ignored | {} | []',
		'pointer-cancelled/other-pointer': 'resolved/hovering | ignored | {} | []',
		'pointer-capture-lost': 'resolved/hovering | ignored | {} | []',
		'pointer-capture-lost/other-pointer': 'resolved/hovering | ignored | {} | []',
		'key-pressed':
			'resolved/hovering | consumed | {"layout":{"kind":"resolved","layout":{"a":55,"b":45},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":55,"b":45}}]} | [{"type":"report-layout","values":[55,45]},{"type":"complete-layout","values":[55,45]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":55,"b":45}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":55,"inPixels":550},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":45,"inPixels":450},"previous":{"asPercentage":50,"inPixels":500}}]',
		'key-pressed/rtl':
			'resolved/hovering | consumed | {"layout":{"kind":"resolved","layout":{"a":45,"b":55},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":45,"b":55}}]} | [{"type":"report-layout","values":[45,55]},{"type":"complete-layout","values":[45,55]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":45,"b":55}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":45,"inPixels":450},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":55,"inPixels":550},"previous":{"asPercentage":50,"inPixels":500}}]',
		'key-pressed/inert-handle': 'resolved/hovering | ignored | {} | []',
		'cycle-key-pressed': 'resolved/hovering | consumed | {} | [{"type":"focus-handle","handle":"h2"}]',
		'cycle-key-pressed/disabled': 'resolved/hovering | ignored | {} | []',
		'handle-double-clicked': 'resolved/hovering | ignored | {} | []',
		'handle-double-clicked/default-size':
			'resolved/hovering | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-layout':
			'resolved/hovering | ignored | {"layout":{"kind":"resolved","layout":{"a":25,"b":75},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":25,"b":75}}]} | [{"type":"report-layout","values":[25,75]},{"type":"complete-layout","values":[25,75]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":25,"b":75}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":25,"inPixels":250},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":75,"inPixels":750},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-resize':
			'resolved/hovering | ignored | {"layout":{"kind":"resolved","layout":{"a":70,"b":30},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":70,"b":30}}]} | [{"type":"report-layout","values":[70,30]},{"type":"complete-layout","values":[70,30]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":70,"b":30}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-resize/pixels':
			'resolved/hovering | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-collapse':
			'resolved/hovering | ignored | {"layout":{"kind":"resolved","layout":{"a":100,"b":0},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":100,"b":0}}],"expanded":{"b":50}} | [{"type":"report-layout","values":[100,0]},{"type":"complete-layout","values":[100,0]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":100,"b":0}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":100,"inPixels":1000},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":0,"inPixels":0},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-collapse/not-collapsible': 'resolved/hovering | ignored | {} | []',
		'program-expand':
			'resolved/hovering | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":60,"b":40}}]} | [{"type":"report-layout","values":[60,40]},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":60,"inPixels":600},"previous":{"asPercentage":100,"inPixels":1000}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":40,"inPixels":400},"previous":{"asPercentage":0,"inPixels":0}}]',
		'program-expand/expanded': 'resolved/hovering | ignored | {} | []',
	},
	'resolved/hovering/awaiting': {
		measured: 'resolved/hovering/awaiting | ignored | {"groupSize":800} | []',
		'measured/zero': 'resolved/hovering/awaiting | ignored | {"groupSize":0} | []',
		'measured/metrics':
			'resolved/hovering/awaiting | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":20,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | []',
		'panel-announced': 'resolved/hovering/awaiting | ignored | {} | []',
		'panel-announced/known': 'resolved/hovering/awaiting | ignored | {} | []',
		'panel-added':
			'resolved/idle | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"membership":{"kind":"settled"},"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"idle"}}} | [{"type":"read-layout","key":"spartan-resizable:g:a:b:c"}]',
		'panel-added/awaiting-others':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"membership":{"kind":"awaiting","panels":["d"]},"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"idle"}}} | []',
		'panel-removed':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a"],"changed":{}},"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"idle"}}} | []',
		'panel-removed/awaiting-others':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a"],"changed":{}},"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"idle"}}} | []',
		'panel-removed/announced':
			'resolved/idle | ignored | {"membership":{"kind":"settled"},"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"idle"}}} | []',
		'panel-input-changed':
			'resolved/hovering/awaiting | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"70%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | []',
		'layout-input-changed':
			'resolved/hovering/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'layout-input-changed/wrong-length':
			'resolved/hovering/awaiting/pending | ignored | {"pendingInput":{"kind":"pending","value":[100]}} | []',
		'options-changed/orientation':
			'resolved/hovering/awaiting | ignored | {"options":{"orientation":"vertical","disabled":false,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/disabled':
			'resolved/hovering/awaiting | ignored | {"options":{"orientation":"horizontal","disabled":true,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/keyboard-step':
			'resolved/hovering/awaiting | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":10,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/auto-save-id':
			'resolved/hovering/awaiting | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":5,"autoSaveId":"other","defaultLayout":null}} | []',
		'options-changed/same': 'resolved/hovering/awaiting | ignored | {} | []',
		'storage-changed': 'resolved/hovering/awaiting | ignored | {"reads":[]} | []',
		'layout-loaded':
			'resolved/hovering/awaiting | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"layout","layout":{"a":20,"b":80}}}]} | []',
		'layout-loaded/corrupt':
			'resolved/hovering/awaiting | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"corrupt"}}]} | []',
		destroyed: 'destroyed | ignored | {"kind":"destroyed"} | []',
		'pointer-moved': 'resolved/hovering/awaiting | ignored | {} | []',
		'pointer-moved/same-layout': 'resolved/hovering/awaiting | ignored | {} | []',
		'pointer-moved/no-region':
			'resolved/idle/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"idle"}}} | []',
		'pointer-moved/other-pointer': 'resolved/hovering/awaiting | ignored | {} | []',
		'pointer-left':
			'resolved/idle/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"idle"}}} | []',
		'pointer-pressed':
			'resolved/dragging/awaiting | consumed | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}}} | [{"type":"capture-pointer","pointerId":1},{"type":"focus-handle","handle":"h"},{"type":"drag-started"}]',
		'pointer-pressed/secondary-button': 'resolved/hovering/awaiting | ignored | {} | []',
		'pointer-pressed/inert-handle': 'resolved/hovering/awaiting | ignored | {} | []',
		'pointer-pressed/no-region': 'resolved/hovering/awaiting | ignored | {} | []',
		'pointer-pressed/other-pointer':
			'resolved/dragging/awaiting | consumed | {"layout":{"kind":"resolved","layout":{"a":50,"b":50},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":2,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}}} | [{"type":"capture-pointer","pointerId":2},{"type":"focus-handle","handle":"h"},{"type":"drag-started"}]',
		'pointer-released': 'resolved/hovering/awaiting | ignored | {} | []',
		'pointer-released/no-region': 'resolved/hovering/awaiting | ignored | {} | []',
		'pointer-released/other-pointer': 'resolved/hovering/awaiting | ignored | {} | []',
		'pointer-cancelled': 'resolved/hovering/awaiting | ignored | {} | []',
		'pointer-cancelled/other-pointer': 'resolved/hovering/awaiting | ignored | {} | []',
		'pointer-capture-lost': 'resolved/hovering/awaiting | ignored | {} | []',
		'pointer-capture-lost/other-pointer': 'resolved/hovering/awaiting | ignored | {} | []',
		'key-pressed':
			'resolved/hovering/awaiting | consumed | {"layout":{"kind":"resolved","layout":{"a":55,"b":45},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":55,"b":45}}]} | [{"type":"report-layout","values":[55,45]},{"type":"complete-layout","values":[55,45]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":55,"b":45}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":55,"inPixels":550},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":45,"inPixels":450},"previous":{"asPercentage":50,"inPixels":500}}]',
		'key-pressed/rtl':
			'resolved/hovering/awaiting | consumed | {"layout":{"kind":"resolved","layout":{"a":45,"b":55},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":45,"b":55}}]} | [{"type":"report-layout","values":[45,55]},{"type":"complete-layout","values":[45,55]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":45,"b":55}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":45,"inPixels":450},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":55,"inPixels":550},"previous":{"asPercentage":50,"inPixels":500}}]',
		'key-pressed/inert-handle': 'resolved/hovering/awaiting | ignored | {} | []',
		'cycle-key-pressed': 'resolved/hovering/awaiting | consumed | {} | [{"type":"focus-handle","handle":"h2"}]',
		'cycle-key-pressed/disabled': 'resolved/hovering/awaiting | ignored | {} | []',
		'handle-double-clicked': 'resolved/hovering/awaiting | ignored | {} | []',
		'handle-double-clicked/default-size':
			'resolved/hovering/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-layout':
			'resolved/hovering/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":25,"b":75},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":25,"b":75}}]} | [{"type":"report-layout","values":[25,75]},{"type":"complete-layout","values":[25,75]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":25,"b":75}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":25,"inPixels":250},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":75,"inPixels":750},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-resize':
			'resolved/hovering/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":70,"b":30},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":70,"b":30}}]} | [{"type":"report-layout","values":[70,30]},{"type":"complete-layout","values":[70,30]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":70,"b":30}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-resize/pixels':
			'resolved/hovering/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"complete-layout","values":[30,70]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":30,"b":70}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-collapse':
			'resolved/hovering/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":100,"b":0},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":100,"b":0}}],"expanded":{"b":50}} | [{"type":"report-layout","values":[100,0]},{"type":"complete-layout","values":[100,0]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":100,"b":0}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":100,"inPixels":1000},"previous":{"asPercentage":50,"inPixels":500}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":0,"inPixels":0},"previous":{"asPercentage":50,"inPixels":500}}]',
		'program-collapse/not-collapsible': 'resolved/hovering/awaiting | ignored | {} | []',
		'program-expand':
			'resolved/hovering/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}},"layouts":[{"key":"a,b","layout":{"a":60,"b":40}}]} | [{"type":"report-layout","values":[60,40]},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}},{"type":"panel-resized","panelId":"a","size":{"asPercentage":60,"inPixels":600},"previous":{"asPercentage":100,"inPixels":1000}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":40,"inPixels":400},"previous":{"asPercentage":0,"inPixels":0}}]',
		'program-expand/expanded': 'resolved/hovering/awaiting | ignored | {} | []',
	},
	'resolved/dragging': {
		measured: 'resolved/dragging | ignored | {"groupSize":800} | []',
		'measured/zero': 'resolved/dragging | ignored | {"groupSize":0} | []',
		'measured/metrics':
			'resolved/dragging | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":20,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | []',
		'panel-announced': 'resolved/dragging/awaiting | ignored | {"membership":{"kind":"awaiting","panels":["c"]}} | []',
		'panel-announced/known': 'resolved/dragging | ignored | {} | []',
		'panel-added':
			'resolved/idle | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}},{"type":"read-layout","key":"spartan-resizable:g:a:b:c"}]',
		'panel-added/awaiting-others':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"membership":{"kind":"awaiting","panels":["d"]},"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'panel-removed':
			'resolved/idle | ignored | {"panels":{"order":["a"],"changed":{}},"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}},{"type":"read-layout","key":"spartan-resizable:g:a"}]',
		'panel-removed/awaiting-others':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a"],"changed":{}},"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'panel-removed/announced': 'resolved/dragging | ignored | {} | []',
		'panel-input-changed':
			'resolved/dragging | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"70%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"layout":{"kind":"resolved","layout":{"a":70,"b":30},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}}} | [{"type":"report-layout","values":[70,30]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":40,"inPixels":400}}]',
		'layout-input-changed':
			'resolved/dragging | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":40,"inPixels":400}}]',
		'layout-input-changed/wrong-length':
			'resolved/dragging/pending | ignored | {"pendingInput":{"kind":"pending","value":[100]}} | []',
		'options-changed/orientation':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}},"options":{"orientation":"vertical","disabled":false,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'options-changed/disabled':
			'resolved/dragging | ignored | {"options":{"orientation":"horizontal","disabled":true,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/keyboard-step':
			'resolved/dragging | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":10,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/auto-save-id':
			'resolved/dragging | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":5,"autoSaveId":"other","defaultLayout":null}} | []',
		'options-changed/same': 'resolved/dragging | ignored | {} | []',
		'storage-changed': 'resolved/dragging | ignored | {"reads":[]} | []',
		'layout-loaded':
			'resolved/dragging | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"layout","layout":{"a":20,"b":80}}}]} | []',
		'layout-loaded/corrupt':
			'resolved/dragging | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"corrupt"}}]} | []',
		destroyed: 'destroyed | ignored | {"kind":"destroyed"} | []',
		'pointer-moved':
			'resolved/dragging | ignored | {"layout":{"kind":"resolved","layout":{"a":70,"b":30},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":70,"b":30}}]} | [{"type":"report-layout","values":[70,30]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":40,"inPixels":400}}]',
		'pointer-moved/same-layout':
			'resolved/dragging | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"max"}}} | []',
		'pointer-moved/no-region':
			'resolved/dragging | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"max"}}} | []',
		'pointer-moved/other-pointer': 'resolved/dragging | ignored | {} | []',
		'pointer-left': 'resolved/dragging | ignored | {} | []',
		'pointer-pressed': 'resolved/dragging | ignored | {} | []',
		'pointer-pressed/secondary-button': 'resolved/dragging | ignored | {} | []',
		'pointer-pressed/inert-handle': 'resolved/dragging | ignored | {} | []',
		'pointer-pressed/no-region': 'resolved/dragging | ignored | {} | []',
		'pointer-pressed/other-pointer': 'resolved/dragging | ignored | {} | []',
		'pointer-released':
			'resolved/hovering | consumed | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'pointer-released/no-region':
			'resolved/idle | consumed | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'pointer-released/other-pointer': 'resolved/dragging | ignored | {} | []',
		'pointer-cancelled':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'pointer-cancelled/other-pointer': 'resolved/dragging | ignored | {} | []',
		'pointer-capture-lost':
			'resolved/idle | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'pointer-capture-lost/other-pointer': 'resolved/dragging | ignored | {} | []',
		'key-pressed':
			'resolved/dragging | consumed | {"layout":{"kind":"resolved","layout":{"a":65,"b":35},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":65,"b":35}}]} | [{"type":"report-layout","values":[65,35]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":65,"inPixels":650},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":35,"inPixels":350},"previous":{"asPercentage":40,"inPixels":400}}]',
		'key-pressed/rtl':
			'resolved/dragging | consumed | {"layout":{"kind":"resolved","layout":{"a":55,"b":45},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":55,"b":45}}]} | [{"type":"report-layout","values":[55,45]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":55,"inPixels":550},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":45,"inPixels":450},"previous":{"asPercentage":40,"inPixels":400}}]',
		'key-pressed/inert-handle': 'resolved/dragging | ignored | {} | []',
		'cycle-key-pressed': 'resolved/dragging | consumed | {} | [{"type":"focus-handle","handle":"h2"}]',
		'cycle-key-pressed/disabled': 'resolved/dragging | ignored | {} | []',
		'handle-double-clicked': 'resolved/dragging | ignored | {} | []',
		'handle-double-clicked/default-size':
			'resolved/dragging | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":40,"inPixels":400}}]',
		'program-layout':
			'resolved/dragging | ignored | {"layout":{"kind":"resolved","layout":{"a":25,"b":75},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":25,"b":75}}]} | [{"type":"report-layout","values":[25,75]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":25,"inPixels":250},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":75,"inPixels":750},"previous":{"asPercentage":40,"inPixels":400}}]',
		'program-resize':
			'resolved/dragging | ignored | {"layout":{"kind":"resolved","layout":{"a":70,"b":30},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":70,"b":30}}]} | [{"type":"report-layout","values":[70,30]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":40,"inPixels":400}}]',
		'program-resize/pixels':
			'resolved/dragging | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":40,"inPixels":400}}]',
		'program-collapse':
			'resolved/dragging | ignored | {"layout":{"kind":"resolved","layout":{"a":100,"b":0},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":100,"b":0}}],"expanded":{"b":40}} | [{"type":"report-layout","values":[100,0]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":100,"inPixels":1000},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":0,"inPixels":0},"previous":{"asPercentage":40,"inPixels":400}}]',
		'program-collapse/not-collapsible': 'resolved/dragging | ignored | {} | []',
		'program-expand':
			'resolved/dragging | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":60,"b":40}}]} | [{"type":"report-layout","values":[60,40]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":60,"inPixels":600},"previous":{"asPercentage":100,"inPixels":1000}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":40,"inPixels":400},"previous":{"asPercentage":0,"inPixels":0}}]',
		'program-expand/expanded': 'resolved/dragging | ignored | {} | []',
	},
	'resolved/dragging/awaiting': {
		measured: 'resolved/dragging/awaiting | ignored | {"groupSize":800} | []',
		'measured/zero': 'resolved/dragging/awaiting | ignored | {"groupSize":0} | []',
		'measured/metrics':
			'resolved/dragging/awaiting | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":20,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | []',
		'panel-announced': 'resolved/dragging/awaiting | ignored | {} | []',
		'panel-announced/known': 'resolved/dragging/awaiting | ignored | {} | []',
		'panel-added':
			'resolved/idle | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"membership":{"kind":"settled"},"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}},{"type":"read-layout","key":"spartan-resizable:g:a:b:c"}]',
		'panel-added/awaiting-others':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a","b","c"],"changed":{"c":{"inputs":{"panelId":"c","collapsible":false,"defaultSize":null,"minSize":"0%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}},"membership":{"kind":"awaiting","panels":["d"]},"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'panel-removed':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a"],"changed":{}},"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'panel-removed/awaiting-others':
			'resolved/idle/awaiting | ignored | {"panels":{"order":["a"],"changed":{}},"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'panel-removed/announced':
			'resolved/idle | ignored | {"membership":{"kind":"settled"},"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'panel-input-changed':
			'resolved/dragging/awaiting | ignored | {"panels":{"order":["a","b"],"changed":{"a":{"inputs":{"panelId":"a","collapsible":false,"defaultSize":null,"minSize":"70%","maxSize":"100%","collapsedSize":"0%"},"metrics":{"fontSize":16,"rootFontSize":16,"viewportWidth":1000,"viewportHeight":1000}}}}} | []',
		'layout-input-changed':
			'resolved/dragging/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":40,"inPixels":400}}]',
		'layout-input-changed/wrong-length':
			'resolved/dragging/awaiting/pending | ignored | {"pendingInput":{"kind":"pending","value":[100]}} | []',
		'options-changed/orientation':
			'resolved/idle/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}},"options":{"orientation":"vertical","disabled":false,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'options-changed/disabled':
			'resolved/dragging/awaiting | ignored | {"options":{"orientation":"horizontal","disabled":true,"keyboardStep":5,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/keyboard-step':
			'resolved/dragging/awaiting | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":10,"autoSaveId":"g","defaultLayout":null}} | []',
		'options-changed/auto-save-id':
			'resolved/dragging/awaiting | ignored | {"options":{"orientation":"horizontal","disabled":false,"keyboardStep":5,"autoSaveId":"other","defaultLayout":null}} | []',
		'options-changed/same': 'resolved/dragging/awaiting | ignored | {} | []',
		'storage-changed': 'resolved/dragging/awaiting | ignored | {"reads":[]} | []',
		'layout-loaded':
			'resolved/dragging/awaiting | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"layout","layout":{"a":20,"b":80}}}]} | []',
		'layout-loaded/corrupt':
			'resolved/dragging/awaiting | ignored | {"reads":[{"key":"spartan-resizable:g:a:b","saved":{"kind":"corrupt"}}]} | []',
		destroyed: 'destroyed | ignored | {"kind":"destroyed"} | []',
		'pointer-moved':
			'resolved/dragging/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":70,"b":30},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":70,"b":30}}]} | [{"type":"report-layout","values":[70,30]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":40,"inPixels":400}}]',
		'pointer-moved/same-layout':
			'resolved/dragging/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"max"}}} | []',
		'pointer-moved/no-region':
			'resolved/dragging/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"max"}}} | []',
		'pointer-moved/other-pointer': 'resolved/dragging/awaiting | ignored | {} | []',
		'pointer-left': 'resolved/dragging/awaiting | ignored | {} | []',
		'pointer-pressed': 'resolved/dragging/awaiting | ignored | {} | []',
		'pointer-pressed/secondary-button': 'resolved/dragging/awaiting | ignored | {} | []',
		'pointer-pressed/inert-handle': 'resolved/dragging/awaiting | ignored | {} | []',
		'pointer-pressed/no-region': 'resolved/dragging/awaiting | ignored | {} | []',
		'pointer-pressed/other-pointer': 'resolved/dragging/awaiting | ignored | {} | []',
		'pointer-released':
			'resolved/hovering/awaiting | consumed | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"hovering","region":{"panels":["a","b"],"handle":"h"}}}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'pointer-released/no-region':
			'resolved/idle/awaiting | consumed | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"release-pointer","pointerId":1},{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'pointer-released/other-pointer': 'resolved/dragging/awaiting | ignored | {} | []',
		'pointer-cancelled':
			'resolved/idle/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'pointer-cancelled/other-pointer': 'resolved/dragging/awaiting | ignored | {} | []',
		'pointer-capture-lost':
			'resolved/idle/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"idle"}}} | [{"type":"drag-ended"},{"type":"complete-layout","values":[60,40]},{"type":"save-layout","key":"spartan-resizable:g:a:b","layout":{"a":60,"b":40}}]',
		'pointer-capture-lost/other-pointer': 'resolved/dragging/awaiting | ignored | {} | []',
		'key-pressed':
			'resolved/dragging/awaiting | consumed | {"layout":{"kind":"resolved","layout":{"a":65,"b":35},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":65,"b":35}}]} | [{"type":"report-layout","values":[65,35]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":65,"inPixels":650},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":35,"inPixels":350},"previous":{"asPercentage":40,"inPixels":400}}]',
		'key-pressed/rtl':
			'resolved/dragging/awaiting | consumed | {"layout":{"kind":"resolved","layout":{"a":55,"b":45},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":55,"b":45}}]} | [{"type":"report-layout","values":[55,45]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":55,"inPixels":550},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":45,"inPixels":450},"previous":{"asPercentage":40,"inPixels":400}}]',
		'key-pressed/inert-handle': 'resolved/dragging/awaiting | ignored | {} | []',
		'cycle-key-pressed': 'resolved/dragging/awaiting | consumed | {} | [{"type":"focus-handle","handle":"h2"}]',
		'cycle-key-pressed/disabled': 'resolved/dragging/awaiting | ignored | {} | []',
		'handle-double-clicked': 'resolved/dragging/awaiting | ignored | {} | []',
		'handle-double-clicked/default-size':
			'resolved/dragging/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":40,"inPixels":400}}]',
		'program-layout':
			'resolved/dragging/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":25,"b":75},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":25,"b":75}}]} | [{"type":"report-layout","values":[25,75]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":25,"inPixels":250},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":75,"inPixels":750},"previous":{"asPercentage":40,"inPixels":400}}]',
		'program-resize':
			'resolved/dragging/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":70,"b":30},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":70,"b":30}}]} | [{"type":"report-layout","values":[70,30]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":40,"inPixels":400}}]',
		'program-resize/pixels':
			'resolved/dragging/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":30,"b":70},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":30,"b":70}}]} | [{"type":"report-layout","values":[30,70]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":30,"inPixels":300},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":70,"inPixels":700},"previous":{"asPercentage":40,"inPixels":400}}]',
		'program-collapse':
			'resolved/dragging/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":100,"b":0},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":100,"b":0}}],"expanded":{"b":40}} | [{"type":"report-layout","values":[100,0]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":100,"inPixels":1000},"previous":{"asPercentage":60,"inPixels":600}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":0,"inPixels":0},"previous":{"asPercentage":40,"inPixels":400}}]',
		'program-collapse/not-collapsible': 'resolved/dragging/awaiting | ignored | {} | []',
		'program-expand':
			'resolved/dragging/awaiting | ignored | {"layout":{"kind":"resolved","layout":{"a":60,"b":40},"interaction":{"kind":"dragging","region":{"panels":["a","b"],"handle":"h"},"pointerId":1,"origin":500,"startLayout":{"a":50,"b":50},"edge":"none"}},"layouts":[{"key":"a,b","layout":{"a":60,"b":40}}]} | [{"type":"report-layout","values":[60,40]},{"type":"panel-resized","panelId":"a","size":{"asPercentage":60,"inPixels":600},"previous":{"asPercentage":100,"inPixels":1000}},{"type":"panel-resized","panelId":"b","size":{"asPercentage":40,"inPixels":400},"previous":{"asPercentage":0,"inPixels":0}}]',
		'program-expand/expanded': 'resolved/dragging/awaiting | ignored | {} | []',
	},
	destroyed: {
		measured: 'destroyed | ignored | {} | []',
		'measured/zero': 'destroyed | ignored | {} | []',
		'measured/metrics': 'destroyed | ignored | {} | []',
		'panel-announced': 'destroyed | ignored | {} | []',
		'panel-announced/known': 'destroyed | ignored | {} | []',
		'panel-added': 'destroyed | ignored | {} | []',
		'panel-added/awaiting-others': 'destroyed | ignored | {} | []',
		'panel-removed': 'destroyed | ignored | {} | []',
		'panel-removed/awaiting-others': 'destroyed | ignored | {} | []',
		'panel-removed/announced': 'destroyed | ignored | {} | []',
		'panel-input-changed': 'destroyed | ignored | {} | []',
		'layout-input-changed': 'destroyed | ignored | {} | []',
		'layout-input-changed/wrong-length': 'destroyed | ignored | {} | []',
		'options-changed/orientation': 'destroyed | ignored | {} | []',
		'options-changed/disabled': 'destroyed | ignored | {} | []',
		'options-changed/keyboard-step': 'destroyed | ignored | {} | []',
		'options-changed/auto-save-id': 'destroyed | ignored | {} | []',
		'options-changed/same': 'destroyed | ignored | {} | []',
		'storage-changed': 'destroyed | ignored | {} | []',
		'layout-loaded': 'destroyed | ignored | {} | []',
		'layout-loaded/corrupt': 'destroyed | ignored | {} | []',
		destroyed: 'destroyed | ignored | {} | []',
		'pointer-moved': 'destroyed | ignored | {} | []',
		'pointer-moved/same-layout': 'destroyed | ignored | {} | []',
		'pointer-moved/no-region': 'destroyed | ignored | {} | []',
		'pointer-moved/other-pointer': 'destroyed | ignored | {} | []',
		'pointer-left': 'destroyed | ignored | {} | []',
		'pointer-pressed': 'destroyed | ignored | {} | []',
		'pointer-pressed/secondary-button': 'destroyed | ignored | {} | []',
		'pointer-pressed/inert-handle': 'destroyed | ignored | {} | []',
		'pointer-pressed/no-region': 'destroyed | ignored | {} | []',
		'pointer-pressed/other-pointer': 'destroyed | ignored | {} | []',
		'pointer-released': 'destroyed | ignored | {} | []',
		'pointer-released/no-region': 'destroyed | ignored | {} | []',
		'pointer-released/other-pointer': 'destroyed | ignored | {} | []',
		'pointer-cancelled': 'destroyed | ignored | {} | []',
		'pointer-cancelled/other-pointer': 'destroyed | ignored | {} | []',
		'pointer-capture-lost': 'destroyed | ignored | {} | []',
		'pointer-capture-lost/other-pointer': 'destroyed | ignored | {} | []',
		'key-pressed': 'destroyed | ignored | {} | []',
		'key-pressed/rtl': 'destroyed | ignored | {} | []',
		'key-pressed/inert-handle': 'destroyed | ignored | {} | []',
		'cycle-key-pressed': 'destroyed | ignored | {} | []',
		'cycle-key-pressed/disabled': 'destroyed | ignored | {} | []',
		'handle-double-clicked': 'destroyed | ignored | {} | []',
		'handle-double-clicked/default-size': 'destroyed | ignored | {} | []',
		'program-layout': 'destroyed | ignored | {} | []',
		'program-resize': 'destroyed | ignored | {} | []',
		'program-resize/pixels': 'destroyed | ignored | {} | []',
		'program-collapse': 'destroyed | ignored | {} | []',
		'program-collapse/not-collapsible': 'destroyed | ignored | {} | []',
		'program-expand': 'destroyed | ignored | {} | []',
		'program-expand/expanded': 'destroyed | ignored | {} | []',
	},
};

function declared(modelSource: string, union: string, discriminant: string): string[] {
	const typed = modelSource.indexOf(`export type ${union}`);
	const start = typed === -1 ? modelSource.indexOf(`export interface ${union}`) : typed;
	if (start === -1) throw new Error(`${union} is not declared in brn-resizable-model.ts`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('resizable transition table', () => {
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
		let layoutKinds: string[] = [];
		let interactionKinds: string[] = [];
		let membershipKinds: string[] = [];
		let pendingKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('resizable-next/src/lib/model/brn-resizable-model.ts');
			stateKinds = declared(source, 'BrnResizableState', 'kind').concat(declared(source, 'BrnResizableLive', 'kind'));
			layoutKinds = declared(source, 'BrnLayoutState', 'kind');
			interactionKinds = declared(source, 'BrnResizableInteraction', 'kind');
			membershipKinds = declared(source, 'BrnMembership', 'kind');
			pendingKinds = declared(source, 'BrnPendingInput', 'kind');
			eventTypes = declared(source, 'BrnResizableEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind, for unmeasured, for resolved with every interaction kind, and for every membership kind', () => {
			const rows = Object.keys(table);
			expect([...new Set(stateKinds)].sort()).toEqual(['destroyed', 'live']);
			expect(layoutKinds).toEqual(['resolved', 'unmeasured']);
			expect(rows).toContain('destroyed');
			expect(rows).toContain('unmeasured');
			for (const interaction of interactionKinds) expect(rows).toContain(`resolved/${interaction}`);
			expect(membershipKinds).toEqual(['awaiting', 'settled']);
			expect(rows).toContain('unmeasured/awaiting');
			for (const interaction of interactionKinds) expect(rows).toContain(`resolved/${interaction}/awaiting`);
			expect(pendingKinds).toEqual(['none', 'pending']);
			expect(rows).toContain('resolved/idle/pending');
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

describe('layout-input-changed', () => {
	test('adopts the input while dragging and the drag goes on from its start layout, as upstream moves from initialLayoutMap', () => {
		const dragging = starts['resolved/dragging'];
		const adopted = nextBrnResizableState(dragging, { type: 'layout-input-changed', value: [30, 70] }, context);
		expect(brnCurrentLayout(adopted.state)).toEqual({ a: 30, b: 70 });
		const moved = nextBrnResizableState(
			adopted.state,
			{ type: 'pointer-moved', pointerId: 1, position: brnPx(700), region: REGION },
			context,
		);
		expect(brnCurrentLayout(moved.state)).toEqual({ a: 70, b: 30 });
	});

	test('a later resolution keeps the adopted input, without re-reading it', () => {
		const idle: BrnResizableState<string, string> = starts['resolved/idle'];
		const adopted = nextBrnResizableState(idle, { type: 'layout-input-changed', value: [20, 80] }, context);
		const measured = nextBrnResizableState(
			adopted.state,
			{ type: 'measured', groupSize: brnPx(900), metrics: [] },
			context,
		);
		expect(brnCurrentLayout(measured.state)).toEqual({ a: 20, b: 80 });
	});

	test('keeps an input that does not fit yet as pending, and adopts it when the panel it needs joins', () => {
		const idle: BrnResizableState<string, string> = starts['resolved/idle'];
		const pending = nextBrnResizableState(idle, { type: 'layout-input-changed', value: [20, 30, 50] }, context);
		expect(brnCurrentLayout(pending.state)).toEqual({ a: 50, b: 50 });
		const joined = nextBrnResizableState(
			pending.state,
			{
				type: 'panel-added',
				panel: 'c',
				inputs: {
					panelId: 'c',
					collapsible: false,
					defaultSize: null,
					minSize: '0%',
					maxSize: '100%',
					collapsedSize: '0%',
				},
				metrics: METRICS,
				offsets: offsetsOf(['a', 'b', 'c']),
			},
			context,
		);
		expect(joined.commands).toEqual([{ type: 'read-layout', key: 'spartan-resizable:g:a:b:c' }]);
		const loaded = nextBrnResizableState(
			joined.state,
			{ type: 'layout-loaded', key: 'spartan-resizable:g:a:b:c', text: null },
			context,
		);
		expect(brnCurrentLayout(loaded.state)).toEqual({ a: 20, b: 30, c: 50 });
		expect(loaded.state.kind === 'live' && loaded.state.pendingInput).toEqual({ kind: 'none' });
	});
});
