# The presentation video, filmed inside the game

These scripts made the 50 second film that presents the game (French and English). Nothing is drawn by hand: each shot opens the real game in a browser without a window, stages it, and takes thirty pictures for each second of a time that only moves when a picture is asked for.

They expect a working folder, named by the variable `WORK`:

| Place | What it holds |
| --- | --- |
| `$WORK/film/` | these scripts, and `game.html`: a finished build of the game (`dist/index.html`) |
| `$WORK/film/out/` | the pictures, the sound, the finished films |
| `$WORK/trial/` | a checkout of the game with its packages installed, for its sound and its words |

They need Node, Playwright with Chromium, Python with Pillow and NumPy, and ffmpeg.

1. **Film the shots**: `./shoot.sh s01pearl s02mission s03a ...` (four at a time, about half an hour for the whole film without a graphics card). A job is `id`, or `id:language:size:name:flags`. `./pv.sh s06mined:15` takes one picture in fifteen, to look at.
2. **Put the phone and the computer side by side**: `node compose.mjs fr`, then `en`.
3. **Make the sound**: `node score.mjs` writes what is heard and when, `node sound.mjs` plays it with the synthesizer of the game. `python3 phone.py out/film.wav` says what a phone can play of it.
4. **Cut**: `./cut.sh fr full` puts the shots of `edit.mjs` one after the other and draws the words of `overlay.mjs` over them. `python3 seen.py fr look.jpg 640 3 5 12 20` shows some of these pictures.
5. **Encode**: `./encode.sh out/cut_fr out/words_fr out/film.wav out/film-fr.mp4 19` gives a file of 19 MB, small enough for Discord. A sixth argument sets the number of lines.
6. **Check**: `python3 check.py out/film-fr.mp4 out/sheet 5,9,10,11,12,16,18,22,26,30,34,38,44` measures the length, the cuts, the loudness, and makes sheets of small pictures.

`edit.mjs` is the list of the shots with their seconds; `shots/` holds one file for each of them. The files that begin with `t_` or `s_` are trials.
