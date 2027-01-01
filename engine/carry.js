// A sum with a carry in from the design (a + b + c) on a Gowin chip. nextpnr puts a cell before the carry chain that makes a carry of that
// signal; the one of nextpnr 0.11.825 takes its own carry in as well, which is open: on the chip, what it gives then depends on where the sum
// was placed. Put right here in the routed design as nextpnr has it since (its commit 6030081; Silinx's #11824). Not needed after that version.
const FAULTY = '0101000001011010', RIGHT = '0000000000001010';

/** nextpnr's routed design (its JSON's text) as an object, its carries in right. */
export function carryIns(routed) {
  const j = JSON.parse(routed);
  for (const m of Object.values(j.modules)) for (const { type, parameters: p, connections } of Object.values(m.cells || {})) if (type === 'ALU' && p.CIN_NETTYPE === 'LOGIC' && !connections.CIN?.length && String(p.RAW_ALU_LUT).endsWith(FAULTY)) p.RAW_ALU_LUT = p.RAW_ALU_LUT.slice(0, -16) + RIGHT;
  return j;
}
