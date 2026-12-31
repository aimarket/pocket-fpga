// Says what you type in the serial terminal, in capitals
module top (
  input  wire       clk,      // 27 MHz
  input  wire       uart_rx,
  output wire       uart_tx,
  output wire [5:0] led_n     // the last letter
);
  localparam HZ  = 27_000_000;   // the clock
  localparam BIT = HZ / 115200;  // clocks for each bit

  // in: the first bit is sampled 1.5 bits after the start, the rest 1 bit apart
  reg [10:0] rt = 0;
  reg [3:0]  rn = 0;
  reg [7:0]  rd = 0;
  reg [1:0]  rs = 2'b11;
  reg        got = 0;
  always @(posedge clk) begin
    rs  <= {rs[0], uart_rx};
    got <= 0;
    if (rn == 0) begin
      rt <= BIT + BIT / 2;
      if (!rs[1]) rn <= 9;
    end else if (rt == 0) begin
      rt <= BIT - 1;
      rn <= rn - 1;
      if (rn != 1) rd  <= {rs[1], rd[7:1]};
      else         got <= rs[1];
    end else
      rt <= rt - 1;
  end

  // a to z become A to Z
  wire       small = rd >= "a" && rd <= "z";
  wire [7:0] big   = small ? rd - 8'd32 : rd;

  // out: a letter waits while the one before is still going
  reg        full = 0;
  reg [10:0] tt = 0;
  reg [3:0]  tn = 0;
  reg [9:0]  ts = 10'h3FF;
  always @(posedge clk) begin
    if (got) full <= 1;
    if (tn == 0) begin
      if (full) begin
        ts   <= {1'b1, big, 1'b0};
        tn   <= 10;
        tt   <= 0;
        full <= 0;
      end
    end else if (tt == BIT - 1) begin
      tt <= 0;
      tn <= tn - 1;
      ts <= {1'b1, ts[9:1]};
    end else
      tt <= tt + 1;
  end

  assign uart_tx = ts[0];
  assign led_n   = ~big[5:0];
endmodule
