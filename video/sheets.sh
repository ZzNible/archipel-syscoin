#!/bin/bash
# one sheet per lesson as soon as its pictures are ready
S=$WORK; cd $S/film/look
for n in $(seq 1 200); do for id in forge fourches phares jumeaux genesis ancre pali observatoire express; do if grep -q "^$id exit" done.txt 2>/dev/null && [ ! -f $id.jpg ]; then python3 $S/lsheet.py $S/trial/shots/look_$id $id.jpg 5 480 | sed "s/^/$id /"; fi; done; [ $(ls *.jpg 2>/dev/null | wc -l) -ge 9 ] && break; sleep 5; done
