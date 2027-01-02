# the verdict on the phone: a picture of the real result page (393 by 823 points at 3.6132 pixels each, the first example, the date set to the day of its scan), set under the status bar. mkB.py page.png
import cv2,sys,numpy as np
c=cv2.imread(sys.argv[1]); b=np.full((3170,1420,3),0,'u1'); b[:]=c[4,4]; b[3170-c.shape[0]:]=c
b[196+2815:]=c[4,4]                                            # nothing half shown behind the phone's own bar
cv2.imwrite('tex/screenB.png',b)
