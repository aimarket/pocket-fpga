// A little tune
module top (
  input  wire       clk,   // 27 MHz
  input  wire       s1,    // hold: twice as fast
  output reg        buzz = 0,
  output wire [5:0] led_n
);
  reg [22:0] beat = 0;
  reg [3:0]  step = 0;
  always @(posedge clk) begin
    beat <= beat + (s1 ? 2 : 1);
    if (&beat[22:1] && (s1 || beat[0])) step <= step + 1;
  end

  // half a period of each note, in clocks
  reg [16:0] half;
  always @* case (step)
    0, 1:    half = 51613;   // C4
    2, 3:    half = 34447;   // G4
    4, 5:    half = 30682;   // A4
    6:       half = 34447;   // G4
    7:       half = 0;
    8, 9:    half = 38665;   // F4
    10, 11:  half = 40955;   // E4
    12, 13:  half = 45977;   // D4
    14:      half = 51613;   // C4
    default: half = 0;       // quiet
  endcase

  reg [16:0] t = 0;
  always @(posedge clk)
    if (half == 0) begin
      t    <= 0;
      buzz <= 0;
    end else if (t >= half) begin
      t    <= 0;
      buzz <= ~buzz;
    end else
      t <= t + 1;

  assign led_n = ~(6'd1 << step[2:0]);
endmodule
