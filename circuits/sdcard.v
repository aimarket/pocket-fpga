// An SDHC card on SPI (mode 0): 74 clocks with CS high, then its commands, 0, 8, 55 and 41, 58, 16, 13, 17 (a block read) and 24 (a block
// written), answered a byte after each. 65536 blocks of 512 bytes, the first 64 of which it keeps while the design runs; the others are
// zeros, and a write to one is refused. s_st: off, idle, ready; s_op: the last read, written or refused; s_blk: that block.
module sdcard(input _clk, input CS, SCK, MOSI, output MISO, output reg [1:0] s_st, s_op, output reg [15:0] s_blk);
  reg [7:0] mem [0:32767];
  reg c = 1, s = 0; reg [2:0] n = 0; reg [6:0] in = 0; reg [7:0] o = 255, nx = 255; reg [6:0] woke = 0;
  reg [2:0] st = 0, after = 0; reg [2:0] k = 0; reg [5:0] cmd = 0; reg [31:0] arg = 0; reg [6:0] c7 = 0; reg [39:0] r = 0; reg [2:0] left = 0;
  reg app = 0, tried = 0; reg [9:0] a = 0; reg [15:0] c16 = 0; initial begin s_st = 0; s_op = 0; s_blk = 0; end
  localparam CMD = 0, SAY = 1, TOKEN = 2, READ = 3, WAIT = 4, WRITE = 5, BUSY = 6;
  wire [7:0] b = {in, MOSI}; wire rise = ~CS & ~s & SCK, fall = ~CS & s & ~SCK, kept = arg[15:6] == 0, i = s_st == 1;
  wire [7:0] m = kept ? mem[{arg[5:0], a[8:0]}] : 8'd0;
  function [6:0] crc7(input [6:0] c, input [7:0] d); integer j; begin crc7 = c; for (j = 7; j >= 0; j = j - 1) crc7 = {crc7[5:0], 1'b0} ^ (crc7[6] ^ d[j] ? 7'h09 : 7'h00); end endfunction
  function [15:0] crc16(input [15:0] c, input [7:0] d); integer j; begin crc16 = c; for (j = 7; j >= 0; j = j - 1) crc16 = {crc16[14:0], 1'b0} ^ (crc16[15] ^ d[j] ? 16'h1021 : 16'h0000); end endfunction
  task say(input [39:0] x, input [2:0] l, input [2:0] then); begin r <= x; left <= l; after <= then; st <= SAY; end endtask
  assign MISO = CS ? 1'bz : o[7];
  always @(posedge _clk) begin
    c <= CS; s <= SCK;
    if (CS) begin k <= 0; n <= 0; if (~s & SCK & s_st == 0 & woke != 74) woke <= woke + 1; end
    if (c & ~CS) o <= nx;
    if (fall) o <= n == 0 ? nx : {o[6:0], 1'b1};
    if (rise) begin in <= {in[5:0], MOSI}; n <= n + 1; end
    if (rise & n == 7) begin
      nx <= 255;
      case (st)
        CMD: if (k == 0) begin if (b[7:6] == 1) begin cmd <= b[5:0]; c7 <= crc7(0, b); k <= 1; end end
          else if (k < 5) begin arg <= {arg[23:0], b}; c7 <= crc7(c7, b); k <= k + 1; end
          else begin
            k <= 0; app <= 0;
            if (s_st == 0 & woke != 74) ;
            else begin
              if (s_st == 0) s_st <= 1;
              if ((cmd == 0 | cmd == 8) & b != {c7, 1'b1}) say({7'h04, s_st != 2, 32'd0}, 1, CMD);
              else if (cmd == 0) begin s_st <= 1; tried <= 0; say({8'h01, 32'd0}, 1, CMD); end
              else if (cmd == 8) say({7'd0, s_st != 2, 20'd0, arg[11:0]}, 5, CMD);
              else if (cmd == 55) begin app <= 1; say({7'd0, s_st != 2, 32'd0}, 1, CMD); end
              else if (app & cmd == 41) begin tried <= 1; if (tried) s_st <= 2; say({7'd0, ~tried & s_st != 2, 32'd0}, 1, CMD); end
              else if (cmd == 58) say({7'd0, s_st != 2, s_st == 2 ? 32'hC0FF8000 : 32'h80FF8000}, 5, CMD);
              else if (cmd == 16) say({1'b0, arg != 512, 5'd0, s_st != 2, 32'd0}, 1, CMD);
              else if (cmd == 13) say({7'd0, s_st != 2, 32'd0}, 2, CMD);
              else if ((cmd == 17 | cmd == 24) & s_st == 2) if (arg[31:16] != 0) say({8'h20, 32'd0}, 1, CMD); else begin a <= 0; c16 <= 0; s_blk <= arg[15:0]; if (cmd == 17) begin s_op <= 1; say({8'd0, 8'hFF, 24'd0}, 2, TOKEN); end else say(40'd0, 1, WAIT); end
              else say({7'h02, s_st != 2, 32'd0}, 1, CMD);
            end
          end
        SAY: begin nx <= r[39:32]; r <= r << 8; left <= left - 1; if (left == 1) st <= after; end
        TOKEN: begin nx <= 8'hFE; st <= READ; end
        READ: begin a <= a + 1; if (a < 512) begin nx <= m; c16 <= crc16(c16, m); end else if (a == 512) nx <= c16[15:8]; else begin nx <= c16[7:0]; st <= CMD; end end
        WAIT: if (b == 8'hFE) st <= WRITE;
        WRITE: begin a <= a + 1; if (a < 512 & kept) mem[{arg[5:0], a[8:0]}] <= b; if (a == 513) begin nx <= kept ? 8'hE5 : 8'hED; s_op <= kept ? 2 : 3; a <= 0; st <= kept ? BUSY : CMD; end end
        default: begin nx <= 0; a <= a + 1; if (a == 7) st <= CMD; end
      endcase
    end
  end
endmodule
