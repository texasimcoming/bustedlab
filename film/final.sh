# the finished film and the website's files, once every scene is there. bash final.sh
cd "$(dirname "$0")"; source ../venv/bin/activate; mkdir -p out ../pub; : > final21.log
python verify.py >> final21.log 2>&1 || { echo STOPPED >> final21.log; exit 1; }
rm -f out/q*.mp4 out/list21.txt; N=$(python -c "from cut import *;print(TOTAL)"); K=12; Z=$(( (N+K-1)/K ))
seq 0 $((K-1)) | xargs -P 4 -I{} sh -c "OMP_NUM_THREADS=1 python edit.py part \$(( {}*$Z )) \$(( ({}+1)*$Z )) out/q{}.mp4"
for i in $(seq 0 $((K-1))); do echo "file 'q$i.mp4'" >> out/list21.txt; done; echo PARTS >> final21.log
# peaks are held under the ceiling after AAC too, for the apps that encode it again
ffmpeg -y -loglevel error -i audio/master.wav -af "aresample=192000,alimiter=limit=0.80:attack=1.5:release=50:level=false,aresample=48000" -c:a pcm_s24le audio/master_tp.wav
I="-f concat -safe 0 -i out/list21.txt -i audio/master_tp.wav -map 0:v -map 1:a"; C="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"; V="scale=out_color_matrix=bt709:out_range=tv"
ffmpeg -y -loglevel error $I -vf "$V,format=yuv420p" -c:v libx264 -preset slow -crf 17 -profile:v high -level 4.1 $C -c:a aac -b:a 320k -shortest -movflags +faststart out/BustedLab-intro.mp4 2>> final21.log && echo FILMDONE $N >> final21.log
ffmpeg -y -loglevel error -i out/BustedLab-intro.mp4 -vf "hqdn3d=1:1:2:2" -c:v libx264 -preset slow -tune film -crf 20 -profile:v high -pix_fmt yuv420p $C -c:a copy -movflags +faststart out/BustedLab-intro-share.mp4 2>> final21.log; echo SHAREDONE >> final21.log
X="-c:a aac -movflags +faststart -shortest -pix_fmt yuv420p -profile:v high -preset slow"
ffmpeg -y -loglevel error $I $X -vf "crop=1920:804:0:138,hqdn3d=1.2:1:3:3,$V" -c:v libx264 -crf 23 -b:a 160k $C ../pub/intro-v4-1080.mp4 2>> final21.log
ffmpeg -y -loglevel error $I $X -vf "crop=1920:804:0:138,hqdn3d=1.2:1:3:3,scale=1280:536:flags=lanczos:out_color_matrix=bt709:out_range=tv" -c:v libx264 -crf 24 -b:a 128k $C ../pub/intro-v4-720.mp4 2>> final21.log
echo WEBDONE >> final21.log
