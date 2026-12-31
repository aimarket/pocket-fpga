// A light that runs back and forth
module top (
  input  wire       clk,    // 27 MHz
  input  wire       s1,     // hold: faster
  input  wire       s2,     // back to the start
  input  wire       hold,   // switch: pause
  input  wire       all,    // button: all on
  output wire [5:0] led_n,  // on the board
  output wire [7:0] ext     // on the bench
);
  localparam HZ   = 27_000_000;  // the clock
  localparam STEP = HZ / 10;     // 0.1 s

  reg [23:0] cnt = 0;
  reg [2:0]  pos = 0;
  reg        dir = 0;

  wire [23:0] lim  = s1 ? STEP / 4 : STEP;
  wire        tick = cnt >= lim - 1;

  always @(posedge clk) begin
    cnt <= tick ? 0 : cnt + 1;
    if (s2) begin
      pos <= 0;
      dir <= 0;
    end else if (tick && !hold) begin
      if (pos == 7 && !dir) begin
        dir <= 1;
        pos <= 6;
      end else if (pos == 0 && dir) begin
        dir <= 0;
        pos <= 1;
      end else
        pos <= dir ? pos - 1 : pos + 1;
    end
  end

  assign ext   = all ? 8'hFF : 8'b1 << pos;
  assign led_n = ~ext[5:0];
endmodule
