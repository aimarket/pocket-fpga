module top(input clk, input btn1, output reg [5:0] led);
  // each pattern held a quarter of a second; 0 is lit
  reg [5:0] pattern [0:7];
  reg [22:0] t = 0;
  reg [2:0] n = 0;
  initial $readmemb("patterns.mem", pattern);
  always @(posedge clk) begin
    t <= t == 23'd6_749_999 ? 0 : t + 1;
    if (t == 0) n <= n + 1;
    led <= btn1 ? ~pattern[n] : 6'd0;
  end
endmodule
