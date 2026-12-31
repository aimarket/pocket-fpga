// A resistor and a capacitor: OUT follows IN, 63 % of the way in their time. _ctl: that time, as the share of the way gone in a cycle:
// 2^-_ctl[4:0], and a half, a quarter, an eighth of it more.
module rc(input _clk, input [11:0] IN, output [11:0] OUT, input [7:0] _ctl);
  reg [31:0] y = 0; assign OUT = y[31:20];
  wire [31:0] a = {IN, 20'd0} >> _ctl[4:0], b = y >> _ctl[4:0];
  always @(posedge _clk) y <= y + a - b + (_ctl[7] ? (a >> 1) - (b >> 1) : 0) + (_ctl[6] ? (a >> 2) - (b >> 2) : 0) + (_ctl[5] ? (a >> 3) - (b >> 3) : 0);
endmodule
