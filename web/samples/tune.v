// A little tune
module top (
  input  wire       clk,   // 27 MHz
  input  wire       s1,    // hold: twice as fast
  output reg        buzz = 0,
  output wire [5:0] led_n
);
  localparam HZ = 27_000_000;  // the clock

  // the next step after 0.3 s
  reg [25:0] beat = 0;
  reg [3:0]  step = 0;
  always @(posedge clk)
    if (beat >= HZ / 10 * 3) begin
      beat <= 0;
      step <= step + 1;
    end else
      beat <= beat + (s1 ? 2 : 1);

  // half a period of each note, in clocks
  reg [17:0] half;
  always @* case (step)
    0, 1:    half = HZ / 523;  // C4, 261.6 Hz
    2, 3:    half = HZ / 784;  // G4
    4, 5:    half = HZ / 880;  // A4
    6:       half = HZ / 784;  // G4
    7:       half = 0;
    8, 9:    half = HZ / 698;  // F4
    10, 11:  half = HZ / 659;  // E4
    12, 13:  half = HZ / 587;  // D4
    14:      half = HZ / 523;  // C4
    default: half = 0;         // quiet
  endcase

  reg [17:0] t = 0;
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
