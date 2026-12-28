#!/bin/bash
# try.sh <shot id> < code : sends code to the live session of a shot (node film.mjs shots/<id>.mjs --live), waits for the answer and prints it
D=$WORK/film/out/$1_live; for i in $(seq 1 ${WAIT:-550}); do [ -f $D/ready ] && break; sleep 0.2; done; [ -f $D/ready ] || { echo "no live session for $1 yet: see out/$1_live.log"; exit 1; }
N=$(ls $D/*.txt 2>/dev/null | wc -l); K=$((N+1)); cat > $D/do.tmp; mv $D/do.tmp $D/do.js; for i in $(seq 1 ${WAIT:-550}); do [ -f $D/$K.txt ] && break; [ -f $D/ready ] || { echo "the session has closed"; exit 1; }; sleep 0.2; done; [ -f $D/$K.txt ] && cat $D/$K.txt || echo "still working after a while: read $D/$K.txt in a moment"
