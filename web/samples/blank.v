module top (
  input  wire       clk,   // 27 MHz
  output wire [5:0] led_n  // on the board, 0 is lit
);
  reg [24:0] cnt = 0;

  always @(posedge clk)
    cnt <= cnt + 1;

  assign led_n = ~{5'b0, cnt[24]};
endmodule
