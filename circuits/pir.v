// The motion sensor HC-SR501, its hold time at its shortest: OUT is 1 while someone moves and for 3 s after (single: 3 s from the first
// move), then it is blind for 2.5 s. _ctl[0], someone moves; _ctl[1], single.
module pir(input _clk, input [31:0] _hz, output OUT, input [1:0] _ctl);
  reg [27:0] f = 0; wire [28:0] g = f + 29'd1000000; wire us = g >= _hz[28:0]; always @(posedge _clk) f <= us ? g - _hz[28:0] : g;   // (a microsecond, whatever the clock)
  reg [1:0] st = 0; reg [21:0] t = 0;
  assign OUT = st == 1;
  always @(posedge _clk) if (st == 0) begin t <= 0; if (_ctl[0]) st <= 1; end
    else if (st == 1 & _ctl[0] & ~_ctl[1]) t <= 0;
    else if (us) begin t <= t + 1; if (t == (st == 1 ? 2999999 : 2499999)) begin t <= 0; st <= st == 1 ? 2 : 0; end end
endmodule
