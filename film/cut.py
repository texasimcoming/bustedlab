"""The edit: shot order, lengths and every timed word. Both the picture and the sound read this."""
FPS=24
EDIT=[('opn',36),('s0',271),('s1',84),('s2',100),('blk',42),('s4',72),('s6',90),('s5',108),('s7',144),('s8',168),('s10',126),('s11',164),('s12',138),('s9',234)]
START={}; f=0
for k,n in EDIT: START[k]=f/FPS; f+=n
TOTAL=f; DUR=f/FPS
A=lambda s,t: START[s]+t
VO=dict(L01=A('s1',.35),L02=A('s2',1.75),L03=A('blk',.10),L04=A('s4',.35),L05=A('s6',.70),L06=A('s5',1.75),L07=A('s7',.15),L08=A('s7',1.80),L09=A('s7',3.38),L10=A('s8',.40),L11=A('s8',4.05),L18=A('s10',.40),L12=A('s10',2.60),L15=A('s11',.62),L16=A('s11',3.40),L14=A('s9',1.05),L19=A('s12',.42),L20=A('s12',3.50),L21=A('s0',.45),L22=A('s0',4.40),L23=A('s0',7.24),L13a=A('s9',3.45),L13b=A('s9',5.05),L17=A('s9',7.05))
