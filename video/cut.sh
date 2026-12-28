#!/bin/bash
# cut.sh <fr|en> <preview|full> : puts the shots, the words and the sound together
F=$WORK/film; cd $F; L=$1; M=${2:-full}; SUF=""; [ "$M" = preview ] && SUF=_p
node -e "import('$F/edit.mjs').then(m=>{const fs=require('fs'),E=m.default;E.shots.forEach(s=>{if(s.id==='s04play')s.from='s04play_$L';else if('$SUF'&&!fs.existsSync('$F/out/'+s.id+'/00000.jpg'))s.from=s.id+'$SUF'});fs.writeFileSync('$F/out/edit_$L.json',JSON.stringify(E))})"
python3 assemble.py out/edit_$L.json out/cut_$L
node overlay.mjs out/edit_$L.json $L out/words_$L
