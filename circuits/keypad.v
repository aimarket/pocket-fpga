// A 4 x 4 keypad: a key pressed joins its row to its column. _ctl[15:0], the keys down, row by row; _ctl[16], the lines rest at 0 (else at 1)
module keypad(input C1, C2, C3, C4, output R1, R2, R3, R4, input [16:0] _ctl);
  wire [3:0] on = {C4, C3, C2, C1} ^ {4{~_ctl[16]}};
  assign R1 = |(on & _ctl[3:0]) ^ ~_ctl[16], R2 = |(on & _ctl[7:4]) ^ ~_ctl[16], R3 = |(on & _ctl[11:8]) ^ ~_ctl[16], R4 = |(on & _ctl[15:12]) ^ ~_ctl[16];
endmodule
