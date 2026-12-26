source ../venv/bin/activate; mkdir -p out; rm -f out/p*.mp4 out/list.txt; N=$(python -c "from cut import *;print(TOTAL)"); K=8; Z=$(( (N+K-1)/K ))
seq 0 $((K-1)) | xargs -P 4 -I{} sh -c "python edit.py part \$(( {}*$Z )) \$(( ({}+1)*$Z )) out/p{}.mp4"
for i in $(seq 0 $((K-1))); do echo "file 'p$i.mp4'" >> out/list.txt; done
ffmpeg -y -loglevel error -f concat -safe 0 -i out/list.txt -i audio/master.wav -map 0:v -map 1:a -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 17 -profile:v high -level 4.1 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 320k -shortest -movflags +faststart out/BustedLab-intro.mp4 && echo FILMDONE $N
python extras.py
# for the website: a light 1080p file, a phone one, and the cover
F=out/BustedLab-intro.mp4
ffmpeg -y -loglevel error -i $F -c:v libx264 -preset slow -crf 23 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart out/BustedLab-intro-web-1080.mp4
ffmpeg -y -loglevel error -i $F -vf scale=1280:720:flags=lanczos -c:v libx264 -preset slow -crf 24 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart out/BustedLab-intro-web-720.mp4
echo WEBDONE
