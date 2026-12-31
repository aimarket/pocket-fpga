// A ball and a paddle on a monitor (640 x 480)
module top (
  input  wire       clk,    // 27 MHz
  input  wire       left,   // buttons
  input  wire       right,
  output reg        hsync,
  output reg        vsync,
  output reg  [2:0] rgb,
  output reg  [5:0] led_n = 6'h3F  // the score
);
  localparam HZ  = 27_000_000;   // the clock
  localparam DIV = (HZ + 12_500_000) / 25_000_000;  // clocks for each dot
  localparam W   = 90;           // the paddle

  reg [2:0] n = 0;
  reg [9:0] x = 0, y = 0;
  wire      dot   = n == DIV - 1;
  wire      line  = dot && x == 799;
  wire      frame = line && y == 524;
  always @(posedge clk) begin
    n <= dot ? 0 : n + 1;
    if (dot)  x <= line ? 0 : x + 1;
    if (line) y <= frame ? 0 : y + 1;
  end

  reg [9:0] bx = 300, by = 60, px = 275;
  reg       dx = 1,   dy = 1;
  wire      hit = by >= 430 && by < 440 && bx + 14 > px && bx < px + W;
  always @(posedge clk)
    if (frame) begin
      if (left  && px > 4)       px <= px - 5;
      if (right && px < 636 - W) px <= px + 5;
      bx <= dx ? bx + 3 : bx - 3;
      by <= dy ? by + 3 : by - 3;
      if (bx > 620) dx <= 0;
      if (bx < 6)   dx <= 1;
      if (by < 6)   dy <= 1;
      if (dy && hit) begin
        dy    <= 0;
        led_n <= led_n - 1;
      end
      if (by > 466) begin   // missed
        by    <= 60;
        led_n <= 6'h3F;
      end
    end

  wire ball   = x >= bx && x < bx + 14 && y >= by && y < by + 14;
  wire paddle = x >= px && x < px + W && y >= 444 && y < 454;
  wire net    = y[4] && x >= 318 && x < 322;
  always @(posedge clk) begin
    hsync <= ~(x >= 656 && x < 752);
    vsync <= ~(y >= 490 && y < 492);
    rgb   <= x >= 640 || y >= 480 ? 3'b000 :
             ball   ? 3'b110 :
             paddle ? 3'b111 :
             net    ? 3'b010 : 3'b001;
  end
endmodule
