// Digilent's Pmod DA2, two DAC121S101: SYNC falling starts a word, its 16 bits read at SCLK's falls, the voltage changed at the last; two
// bits of it switch the output off.
module pmodda2(input _clk, input SYNC, SCLK, DINA, DINB, output reg [11:0] VOUTA, VOUTB);
  reg c = 1, s = 1; reg [14:0] x = 0, y = 0; reg [4:0] n = 16; initial begin VOUTA = 0; VOUTB = 0; end
  always @(posedge _clk) begin
    c <= SYNC; s <= SCLK;
    if (c & ~SYNC) n <= 0;
    else if (~SYNC & s & ~SCLK & ~n[4]) begin
      x <= {x[13:0], DINA}; y <= {y[13:0], DINB}; n <= n + 1;
      if (n == 15) begin VOUTA <= x[12:11] ? 12'd0 : {x[10:0], DINA}; VOUTB <= y[12:11] ? 12'd0 : {y[10:0], DINB}; end
    end
  end
endmodule
