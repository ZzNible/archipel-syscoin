#!/bin/bash
# pv.sh <id>:<every>[:<size>] ... : quick previews, four at a time; the sheet of each is out/<id>_p.jpg
cd $WORK/film; export SLOT_DIR=/tmp/archipel-film-hd; mkdir -p $SLOT_DIR
one() { IFS=: read -r id ev size <<< "$1"; timeout 700 node film.mjs shots/$id.mjs --preview --every ${ev:-15} ${size:+--size $size} > out/${id}_t.log 2>&1; echo "$(date -u +%H:%M:%S) $id: $(tail -n 1 out/${id}_t.log | cut -c1-150) | $(grep -o 'glints [0-9]*' out/${id}_t.log | head -1)"; }
export -f one; printf '%s\n' "$@" | xargs -P ${P:-4} -I{} bash -c 'one {}'
