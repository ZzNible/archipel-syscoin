#!/bin/bash
# encode.sh <pictures dir> <words dir> <sound.wav> <out.mp4> <megabytes, 0 = high quality> [height]
F=$1; O=$2; A=$3; OUT=$4; MB=$5; H=${6:-1080}; N=$(ls $F/*.jpg | wc -l); SEC=$(python3 -c "print($N/30)"); T=$(mktemp -d)
IN="-framerate 30 -i $F/%05d.jpg -framerate 30 -i $O/%05d.png"; VF="[0:v]scale=1920:1080:flags=lanczos,format=gbrp[b];[b][1:v]overlay=format=auto:eof_action=repeat,scale=-2:$H:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p[v]"
C="-c:v libx264 -profile:v high -preset slower -aq-mode 3 -g 300 -bf 3 -level 4.1 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"
if [ "$MB" = 0 ]; then ffmpeg -hide_banner -loglevel error -y $IN -i $A -filter_complex "$VF" -map "[v]" -map 2:a $C -crf 16 -maxrate 24M -bufsize 48M -c:a aac -b:a 256k -t $SEC -movflags +faststart $OUT
else BR=$(python3 -c "print(int(($MB*1e6*8/$SEC-160e3-12e3)/1000))"); ffmpeg -hide_banner -loglevel error -y $IN -filter_complex "$VF" -map "[v]" $C -b:v ${BR}k -pass 1 -passlogfile $T/p -an -t $SEC -f null /dev/null && ffmpeg -hide_banner -loglevel error -y $IN -i $A -filter_complex "$VF" -map "[v]" -map 2:a $C -b:v ${BR}k -maxrate $((BR*3))k -bufsize $((BR*5))k -pass 2 -passlogfile $T/p -c:a aac -b:a 160k -t $SEC -movflags +faststart $OUT; echo "video ${BR} kbit/s"; fi
rm -rf $T; ls -la $OUT | awk '{printf "%s %.2f MB\n", $NF, $5/1e6}'; ffprobe -v error -show_entries stream=codec_name,profile,width,height,r_frame_rate,pix_fmt:format=duration -of csv=p=0 $OUT
