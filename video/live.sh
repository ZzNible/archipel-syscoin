#!/bin/bash
# live.sh <shot id> [options of film.mjs] : stages a shot and keeps it open in the background. Then: try.sh <shot id> <<'E' ... E
cd $WORK/film; D=out/$1_live; [ -f $D/ready ] && kill $(cat $D/ready) 2>/dev/null; rm -rf $D; id=$1; shift; nohup node film.mjs shots/$id.mjs --live "$@" > out/${id}_live.log 2>&1 & echo "staging $1 in the background: use try.sh, it waits"
