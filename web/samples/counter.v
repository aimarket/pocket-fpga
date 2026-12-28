// A counter, and in counter_tb.v the test that checks it
module counter (
  input  wire       clk,
  input  wire       reset,
  input  wire       en,
  output reg  [3:0] q = 0
);
  always @(posedge clk)
    if (reset)   q <= 0;
    else if (en) q <= q == 9 ? 0 : q + 1;
endmodule
