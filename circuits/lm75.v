// The temperature sensor LM75 on I2C, at 0x48 and what A2 to A0 say: its pointer, then its registers, temperature, configuration, hysteresis
// (75 at power on) and limit (80); a conversion each 100 ms. OS pulls low (or lets go: its polarity) over the limit until under the
// hysteresis, or in interrupt mode until it is read. _ctl: the temperature in half degrees, two's complement.
module lm75(input _clk, input [31:0] _hz, input SCL, inout SDA, output OS, input A0, A1, A2, input [8:0] _ctl);
  reg [31:0] f = 0; reg conv = 0; always @(posedge _clk) begin conv <= f + 10 >= _hz; f <= f + 10 >= _hz ? 0 : f + 10; end
  reg [8:0] temp = 50, hyst = 150, limit = 160; reg [7:0] conf = 0; reg [1:0] p = 0;
  reg [1:0] c = 3, d = 3; reg [3:0] n = 0; reg [7:0] b = 0, q = 0, hi = 0; reg on = 0, first = 0, rd = 0, ack = 0, nack = 0, low = 0, k = 0, named = 0, begun = 0, tx = 0;
  wire start = &c & d == 2'b10, stop = &c & d == 2'b01;
  wire [15:0] r = p == 0 ? {temp, 7'd0} : p == 1 ? {conf, conf} : {p[0] ? limit : hyst, 7'd0};
  assign SDA = ack | (tx & ~q[7]) ? 1'b0 : 1'bz;
  // over its limit, for as many conversions as its queue says
  reg [2:0] q0 = 0; reg hot = 0, out = 0; wire [2:0] need = conf[4] ? (conf[3] ? 6 : 4) : (conf[3] ? 2 : 1); wire past = hot ? $signed(temp) < $signed(hyst) : $signed(temp) > $signed(limit);
  reg done = 0; always @(posedge _clk) if (conv & ~conf[0]) begin temp <= _ctl; done <= 1; end else done <= 0;
  always @(posedge _clk) begin
    if (done) if (!past | (conf[1] & hot & out)) q0 <= 0; else if (q0 + 3'd1 >= need) begin q0 <= 0; hot <= ~hot; out <= conf[1] ? 1 : ~hot; end else q0 <= q0 + 1;
    if (conf[1] & begun) out <= 0;
  end
  assign OS = out ^ conf[2] ? 1'b0 : 1'bz;
  always @(posedge _clk) begin
    c <= {c[0], SCL}; d <= {d[0], SDA}; begun <= 0;
    if (start) begin on <= 1; first <= 1; n <= 0; ack <= 0; rd <= 0; tx <= 0; end
    else if (stop) begin on <= 0; ack <= 0; rd <= 0; tx <= 0; end
    else if (c == 2'b01) begin if (n < 8) b <= {b[6:0], d[0]}; else nack <= d[0]; n <= n + 1; end
    else if (c == 2'b10) begin
      if (n == 8) begin
        tx <= 0;
        if (first) begin if (on & b[7:1] == {4'b1001, A2, A1, A0}) begin ack <= 1; rd <= b[0]; begun <= b[0]; end else on <= 0; k <= 0; named <= 0; end
        else if (on & ~rd) begin
          ack <= 1; named <= 1;
          if (!named) p <= b[1:0]; else if (p == 1) conf <= b[4:0]; else if (p != 0) begin k <= ~k; hi <= b; if (k) if (p[0]) limit <= {hi, b[7]}; else hyst <= {hi, b[7]}; end
        end
      end else if (n == 9) begin
        ack <= 0; n <= 0; first <= 0;
        if (rd) if (first | ~nack) begin q <= k ? r[7:0] : r[15:8]; k <= ~k; tx <= 1; end else on <= 0;
      end else if (tx) q <= q << 1;
    end
  end
endmodule
