# the mix at the level web players expect: -14 LUFS, true peak under -1 dB. bash master.sh
I=$(ffmpeg -hide_banner -nostats -i audio/raw.wav -af ebur128 -f null - 2>&1 | grep "I:" | tail -1 | grep -o '\-[0-9.]*')
G=$(python3 -c "print(round(-14+.25-($I),2))"); echo "in $I LUFS, gain $G dB"
ffmpeg -y -loglevel error -i audio/raw.wav -af "volume=${G}dB,aresample=192000,alimiter=limit=0.84:attack=4:release=90:level=disabled,aresample=48000" -c:a pcm_s24le audio/master.wav
# the copy the film uses: a little more room under the ceiling, because AAC overshoots
ffmpeg -y -loglevel error -i audio/master.wav -af "aresample=192000,alimiter=limit=0.80:attack=4:release=90:level=disabled,aresample=48000" -c:a pcm_s24le audio/master_tp.wav
