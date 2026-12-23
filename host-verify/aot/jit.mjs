import '@angular/compiler'; import { Directive } from '@angular/core';
const fixed = (c) => { const x = c; return x + ' ~hlm'; };
class D {} ; Directive({ selector: '[x]', host: { class: fixed(['p-4', 'm-1'].join(' ')) } })(D); console.log('JIT hostAttrs', D.ɵdir.hostAttrs);
