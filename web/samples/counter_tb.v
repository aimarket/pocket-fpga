`timescale 1ns / 1ps
module counter_tb;
  reg        clk = 0, reset = 1, en = 0;
  wire [3:0] q;
  integer    i, wrong = 0;

  counter dut (.clk(clk), .reset(reset), .en(en), .q(q));

  always #10 clk = ~clk;

  initial begin
    @(negedge clk) reset = 0;
    en = 1;
    for (i = 1; i <= 25; i = i + 1) begin
      @(negedge clk);
      if (q !== i % 10) begin
        $display("%0t ns: q is %0d, not %0d", $time, q, i % 10);
        wrong = wrong + 1;
      end
    end
    en = 0;
    repeat (3) @(negedge clk);
    if (q !== 5) wrong = wrong + 1;
    if (wrong == 0) $display("All right: counts 0 to 9 and holds");
    else            $display("%0d wrong", wrong);
    $finish;
  end
endmodule
