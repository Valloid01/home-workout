// Turnable exercise demo: one shared athlete, small movement files, working muscles highlighted.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const MUSCLES = ['quads','hamstrings','glutes','inner_thighs','calves','chest','abs','obliques','lower_back','lats','upper_back','shoulders','biceps','triceps','forearms','hip_flexors'];
const cache = new Map(), raw = u => { if (!cache.has(u)) cache.set(u, fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r.arrayBuffer(); }).catch(e => { cache.delete(u); throw e; })); return cache.get(u); };
const glb = async u => { const b = await raw(u); return new Promise((a, c) => new GLTFLoader().parse(b, '', a, c)); };
export async function mount(el, {base = '', clip, primary = [], secondary = [], yaw: yaw0 = -.75, pitch: pitch0 = .1, target = .84, distance = 4.35, onTick}) {
  const [g, mv] = await Promise.all([glb(base + 'athlete.glb'), glb(base + clip + '.glb')]);
  const on = {value: 1}, pulse = {value: 1}, act = [0, 1, 2, 3].map(i => new THREE.Vector4(...[0, 1, 2, 3].map(j => { const m = MUSCLES[i * 4 + j]; return primary.includes(m) ? 1 : secondary.includes(m) ? .5 : 0; })));
  // Shadows only on surfaces that face the sun: without this they leak through to his back.
  const lit = THREE.ShaderChunk.lights_fragment_begin.replace('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', 'float face = smoothstep( .02, .3, dot( geometryNormal, directLight.direction ) ); directLight.color *= ( directLight.visible && receiveShadow && face > 0. ) ? 1. - face + face * getShadow( directionalShadowMap');
  const sunny = m => { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', lit); }; return m; };
  const glow = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, {uAct: {value: act}, uOn: on, uPulse: pulse});
    s.vertexShader = 'attribute vec4 _m0,_m1,_m2,_m3; uniform vec4 uAct[4]; varying vec2 vMus;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 a0=_m0*uAct[0],a1=_m1*uAct[1],a2=_m2*uAct[2],a3=_m3*uAct[3]; vec4 hi=max(max(step(.75,uAct[0])*a0,step(.75,uAct[1])*a1),max(step(.75,uAct[2])*a2,step(.75,uAct[3])*a3)); vec4 lo=max(max(a0,a1),max(a2,a3))*2.; vMus=vec2(max(max(hi.x,hi.y),max(hi.z,hi.w)),max(max(lo.x,lo.y),max(lo.z,lo.w)));');
    s.fragmentShader = 'uniform float uOn,uPulse; varying vec2 vMus;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat p=smoothstep(.42,.52,vMus.x),q=smoothstep(.42,.52,vMus.y)*(1.-p); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.06,.62,.55),vec3(.16,.9,.78),uPulse),p*uOn); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.95,.86),q*uOn*.6);'); }; return m; };
  const R = new THREE.WebGLRenderer({antialias: true, alpha: true});
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); el.append(R.domElement);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(26, 1, .1, 30);
  S.add(new THREE.HemisphereLight(0xfff6df, 0x5b7f8d, 1.5));
  const sun = new THREE.DirectionalLight(0xfff0cf, 2.6); sun.position.set(-2, 4, 2.5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -1.7, right: 1.7, top: 2, bottom: -1.4, near: 1, far: 9}); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -.0012; sun.shadow.normalBias = .012; S.add(sun);
  const ramp = new THREE.DataTexture(new Uint8Array([120, 185, 255]), 3, 1, THREE.RedFormat); ramp.needsUpdate = true; ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  const dress = r => r.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; o.receiveShadow = !/Eyes|Brows|Hair/.test(o.name); const m = new THREE.MeshToonMaterial({color: o.material.color, gradientMap: ramp}); o.material = sunny(o.geometry.attributes._m0 ? glow(m) : m); m.customProgramCacheKey = () => o.geometry.attributes._m0 ? 'glow' : 'plain'; } }); dress(g.scene); mv.scene.children.filter(o => o.name !== 'Athlete').forEach(dress);
  S.add(g.scene);
  const props = mv.scene.children.filter(o => o.name !== 'Athlete'); props.forEach(o => g.scene.add(o));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 48), new THREE.ShadowMaterial({color: 0x0b2418, opacity: .38})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
  const M = new THREE.AnimationMixer(g.scene), t0 = Math.min(...mv.animations.flatMap(a => a.tracks.map(k => k.times[0]))), dur = Math.max(...mv.animations.map(a => a.duration)) - t0;
  mv.animations.forEach(a => M.clipAction(a).play());
  let yaw = yaw0, goal = null, pitch = pitch0, t = 0, rate = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1, last = 0, drag = null;
  const c = R.domElement; c.style.cssText = 'display:block;touch-action:pan-y;cursor:grab'; c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Animated 3D athlete. Drag or use the left and right arrow keys to turn.');
  c.onpointerdown = e => { drag = [e.clientX, e.clientY, yaw, pitch]; goal = null; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (drag) { yaw = drag[2] - (e.clientX - drag[0]) * .011; pitch = Math.max(-.02, Math.min(1.2, drag[3] + (e.clientY - drag[1]) * .006)); } };
  c.onpointerup = c.onpointercancel = () => drag = null;
  c.onkeydown = e => { const k = {ArrowLeft: -.2, ArrowRight: .2}[e.key]; if (k) { yaw += k; goal = null; e.preventDefault(); } };
  const size = () => { const w = el.clientWidth, h = el.clientHeight; if (w && h) { R.setSize(w, h); C.aspect = w / h; C.updateProjectionMatrix(); } };
  const ro = new ResizeObserver(size); ro.observe(el); size();
  let seen = true, dead = false; const io = new IntersectionObserver(x => seen = x[0].isIntersecting); io.observe(el);   // no battery use off screen
  // Whole-body framing: joints sampled over the loop, then the camera backs off just enough for the current angle.
  const pts = [], tmp = new THREE.Vector3(), wall = props.find(o => /^Wall/.test(o.name));
  for (let i = 0; i < 8; i++) { M.setTime(t0 + dur * i / 8); g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isBone) { o.getWorldPosition(tmp); pts.push([tmp.x, tmp.z]); } }); }
  const fit = () => { const s = Math.sin(yaw), k = Math.cos(yaw), q = Math.tan(C.fov * Math.PI / 360) * C.aspect; let d = distance; for (const [x, z] of pts) d = Math.max(d, (Math.abs(x * k - z * s) + .13) / q + (x * s + z * k) * Math.cos(pitch)); return Math.min(d, 9); };
  const draw = () => { M.setTime(t0 + t % dur); const y = target, d = fit(); pulse.value = .5 + .5 * Math.sin(performance.now() / 380); C.position.set(Math.sin(yaw) * Math.cos(pitch) * d, y + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d); C.lookAt(0, y, 0); if (wall) wall.visible = C.position.z < wall.position.z; R.render(S, C); onTick?.(t % dur, dur); };
  R.setAnimationLoop(now => { const dt = Math.min(.1, (now - last) / 1000); last = now; if (!seen) return; t += dt * rate; if (goal !== null) { const k = Math.atan2(Math.sin(goal - yaw), Math.cos(goal - yaw)); yaw += k * Math.min(1, dt * 8); if (Math.abs(k) < .004) { yaw = goal; goal = null; } } draw(); });
  return {highlight: v => { on.value = v ? 1 : 0; draw(); }, dispose: () => { dead = true; R.setAnimationLoop(null); ro.disconnect(); io.disconnect(); g.scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); R.dispose(); R.forceContextLoss(); c.remove(); }, view: a => { goal = a; pitch = pitch0; }, speed: r => rate = r, seek: (s, a) => { t = s; rate = 0; if (a !== undefined) { yaw = a; goal = null; } draw(); }, get rate() { return rate; }};
}
