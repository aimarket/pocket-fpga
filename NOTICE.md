# Pocket FPGA bench

An offline Android app to try out Verilog for the Tang Nano 20K and other FPGA boards. Copyright 2026 aimarket. Free software under the GNU Affero General Public
License, version 3 only (LICENSE), with no warranty of any kind. Its source: https://github.com/aimarket/pocket-fpga

It is built from other people's work, whose terms are in THIRD-PARTY-NOTICES.md:

- **Silinx**, Copyright 2026 Pedro Maló: AGPL-3.0-only (https://github.com/pmnmalo/Silinx, version 16.1.0, commit 813ab2c49, used unchanged).
  Its compiled simulation, its checks, its devices, its models of the logic chips (`circuits/netlists.json` and `parts/chips.json`, made from them), and its
  descriptions and drawings of the boards (`boards/more.json`, `boards/pictures/` and `boards/tangnano20k.svg`, taken out of it as files in December 2026); its packages `silinx-fpga` and `silinx-hdl` are under the Apache License 2.0. This app is not made nor endorsed by Silinx's author.
- **Yosys**, by Claire Xenia Wolf and others, and **nextpnr**, by gatecat, Claire Xenia Wolf and others, both packaged as WebAssembly by
  **YoWASP** (Catherine and others): ISC, with libraries under terms of their own, one of them, symfpu, under the GPL, version 3 or later.
- What is known of each maker's bitstreams: **Project Apicula** (Gowin), by Pepijn de Vos and others: MIT; **Project IceStorm** (iCE40), **Project Trellis**
  (ECP5, MachXO2 and MachXO3), **Project Oxide** (Nexus) and **Project X-Ray** (Xilinx's 7 series), by their authors: ISC.
- The fonts **Barlow** and **Inconsolata**: SIL Open Font License 1.1.

What you design with the app is yours: none of these licences covers your own code, nor the file made of it. The ideas the app gives you to
start from, their code (`web/samples/`) and their benches (`web/samples.js`), are yours to reuse with no conditions, not even credit: they are
under the BSD Zero Clause License (0BSD, `web/samples/LICENSE`).

The names of the boards and of the chips are their makers', used to say which ones the app knows; none of them has anything to do with this app.
