// A clock source. _ctl: the share of its period in a cycle of the board's, in 2^32nds.
module clockgen(input _clk, output OUT, input [31:0] _ctl);
  reg [31:0] p = 0; assign OUT = p[31];
  always @(posedge _clk) p <= p + _ctl;
endmodule
