/** what the camera of a challenge never sees costs nothing: the parts of these groups sleep until the challenge is over (or until wake() is called) */
export function unseen(g, ...groups) {
  const L = groups.filter(Boolean).flatMap(o => o.children.filter(c => c.visible)), wake = () => { for (const c of L.splice(0)) c.visible = true; };
  for (const c of L) c.visible = false; g.offs.push(wake); return wake;
}
