"""The edit: shot order, lengths and every timed word. Both the picture and the sound read this."""
FPS=24
EDIT=[('opn',24),('s13',186),('s0',271),('s1',114),('blk',42),('s4',72),('s3',78),('s6',96),('s5',108),('s7',144),('s00',166),('s8',168),('s10',126),('s14',34),('sA',150),('s14b',57),('s11',164),('s12',138),('s9',200)]
SRC={'s14b':('s14',113)}          # a scene that is cut in two: where its second half begins
START={}; f=0
for k,n in EDIT: START[k]=f/FPS; f+=n
TOTAL=f; DUR=f/FPS
A=lambda s,t: START[s]+t
VO=dict(L30=A('s13',1.45),L31=A('s13',4.72),L21=A('s0',.12),L22=A('s0',4.10),L23=A('s0',7.12),L01=A('s1',.35),L02=A('s1',3.22),L03=A('blk',-.06),L04=A('s4',.20),L40=A('s3',.72),L05=A('s6',.30),L06=A('s5',1.75),L07=A('s7',.15),L09=A('s7',3.38),L24=A('s00',.45),L25=A('s00',3.72),L37=A('s8',3.85),L12=A('s10',2.60),L33=A('s14',.20),L34=A('sA',3.72),L38=A('s14b',-.42),L35=A('s11',.45),L36=A('s11',3.40),L41=A('s12',.42),L42=A('s12',2.62),L13a=A('s9',2.25),L13b=A('s9',3.80),L17=A('s9',5.45))
