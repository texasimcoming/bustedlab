# every scene that is left, in film order of importance; a frame that is there is kept
cd "$(dirname "$0")"; source ../venv/bin/activate; w=$1
for q in "r5 s1 11" "r6 s00 12" "r6 s7 12" "r5 s14 11" "r4 s13 12" "r6 s0 10" "r4 s6 12" "r4 s8 11" "r4 s2 11"; do set -- $q; for k in 1 2 3; do python $1.py $2 --samples $3 --stride $w,2 >> r20_$w.log 2>&1 && break; done; done; echo ALLDONE >> r20_$w.log
