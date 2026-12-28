#!/bin/bash
# shoot.sh <job> ... : films shots in full definition, four at a time, and writes one line per finished job in out/shoot.log
# a job is id or id:lang:size:name:flags, for instance s04pc:fr:1280x720:s04pc_fr or s04pc:fr:1920x1080:s04clean:noui
F=$WORK/film; cd $F; LOG=out/shoot.log
one() { IFS=: read -r id lang size name flag <<< "$1"; name=${name:-$id}; t0=$(date +%s); a="shots/$id.mjs --size ${size:-1920x1080} --lang ${lang:-fr} --name $name --q high"; [ "$flag" = noui ] && a="$a --noui --from 3.2"; [ "$flag" = third ] && a="$a --every 3"
  node film.mjs $a > out/$name.film.log 2>&1; c=$?; n=$(ls out/$name/*.jpg 2>/dev/null | wc -l); echo "$(date -u +%H:%M:%S) $name exit $c, $n pictures, $(( $(date +%s) - t0 )) s" >> $LOG; }
export SLOT_DIR=${SLOT_DIR:-/tmp/archipel-film-hd}; mkdir -p $SLOT_DIR; export -f one; export LOG; printf '%s\n' "$@" | xargs -P ${P:-4} -I{} nice -n ${NICE:-0} bash -c 'one {}'
