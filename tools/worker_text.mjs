// import SOURCE from 'worker:relief_worker.js' gives the code of src/relief_worker.js, with everything it needs, as one text: the game stays a single file and starts it from there.
import * as esbuild from 'esbuild';
export const workerText = root => ({ name: 'worker-text', setup(b) {
  b.onResolve({ filter: /^worker:/ }, a => ({ path: a.path.slice(7), namespace: 'worker-text' }) /* the name of the file alone: the folders of whoever builds the game stay out of it */);
  b.onLoad({ filter: /.*/, namespace: 'worker-text' }, async a => { const r = await esbuild.build({ entryPoints: [root + 'src/' + a.path], bundle: true, format: 'iife', target: 'es2021', write: false, minify: true, metafile: true, absWorkingDir: root }); return { contents: r.outputFiles[0].text, loader: 'text', watchFiles: Object.keys(r.metafile.inputs).map(f => root + f) }; });
} });
