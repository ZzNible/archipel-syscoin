#!/bin/bash
# photographs every step of the lessons given, one after the other: look.sh <id> <id> ...
S=$WORK; cd $S/trial
for id in "$@"; do SLOT_DIR=/tmp/archipel-film SLOTS=4 node tools/playtest.mjs $id --shots --log --size 800x450 --q medium --max 400 --tag look-$id --out shots/look_$id > $S/film/look/$id.log 2>&1; echo "$id exit $?" >> $S/film/look/done.txt; done
