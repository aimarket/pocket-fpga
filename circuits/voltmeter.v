// A voltmeter: the mean of what it is on, over a million cycles.
module voltmeter(input _clk, input [11:0] V, output reg [11:0] s_v);
  reg [31:0] sum = 0; reg [19:0] n = 0; initial s_v = 0;
  always @(posedge _clk) begin n <= n + 1; if (&n) begin s_v <= sum[31:20]; sum <= V; end else sum <= sum + V; end
endmodule
