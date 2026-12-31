// How far? A range sensor asked eight times a second, its answer in centimetres
module top (
  input  wire       clk,    // 27 MHz
  output wire       trig,   // to the sensor: measure now
  input  wire       echo,   // from it: high while the sound is on its way
  output reg  [6:0] seg,    // the display's segments, a to g
  output wire [3:0] dig,    // the digits: 0 lights one
  output wire [5:0] led_n   // on the board, 0 is lit
);
  localparam HZ = 27_000_000;  // the clock
  localparam CM = HZ / 17_150; // sound goes a centimetre and back in this time

  // ask: 20 us high, eight times a second
  reg [24:0] t = 0;
  always @(posedge clk) t <= t == HZ / 8 ? 0 : t + 1;
  assign trig = t < HZ / 50_000;

  // count the centimetres while the echo lasts, one decimal digit at a time
  reg [1:0]  e = 0;
  reg [13:0] n = 0;
  reg [3:0]  d0 = 0, d1 = 0, d2 = 0;
  reg [11:0] shown = 0;
  always @(posedge clk) begin
    e <= {e[0], echo};
    if (e == 2'b01) begin n <= CM / 2; d0 <= 0; d1 <= 0; d2 <= 0; end
    else if (e == 2'b11) begin
      if (n < CM - 1) n <= n + 1;
      else begin
        n  <= 0;
        d0 <= d0 == 9 ? 0 : d0 + 1;
        if (d0 == 9) d1 <= d1 == 9 ? 0 : d1 + 1;
        if (d0 == 9 && d1 == 9) d2 <= d2 + 1;
      end
    end else if (e == 2'b10) shown <= {d2, d1, d0};
  end

  // show them, a digit at a time, too quick to see
  reg [16:0] scan = 0;
  always @(posedge clk) scan <= scan + 1;
  assign dig = ~(4'b1000 >> scan[16:15]);
  wire [3:0] d = scan[16:15] == 0 ? shown[3:0] : scan[16:15] == 1 ? shown[7:4] : shown[11:8];
  always @* begin
    case (d)
      0: seg = 7'b0111111;  1: seg = 7'b0000110;  2: seg = 7'b1011011;  3: seg = 7'b1001111;
      4: seg = 7'b1100110;  5: seg = 7'b1101101;  6: seg = 7'b1111101;  7: seg = 7'b0000111;
      8: seg = 7'b1111111;  9: seg = 7'b1101111;  default: seg = 0;
    endcase
    if (scan[16:15] == 3) seg = 0;
  end

  // near: a light for each hand less
  assign led_n = ~{shown < 12'h010, shown < 12'h020, shown < 12'h040, shown < 12'h080, shown < 12'h160, 1'b1};
endmodule
