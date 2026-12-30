// A design's ports, as every side names them.
/** A port's bits, as they are written in the code: 'clk', or 'led[5]' … 'led[0]' (lowest first). */
export const bitsOf = p => (p.w === 1 && !p.vec ? [p.name] : Array.from({ length: p.w }, (_, i) => `${p.name}[${(p.lsb || 0) + i}]`));
export const baseOf = bit => bit.replace(/\[\d+\]$/, '');
export const activeLow = name => /^n?(rst|reset|cs|key|btn)_?n$|^nrst$|_(n|l|b)$/i.test(name);
