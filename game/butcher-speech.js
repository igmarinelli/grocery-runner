// Centiseconds and Rhubarb mouth shapes aligned to Leon's six recordings.
// Use the media clock so delayed starts and buffering stay in sync.
const timings = {
  9: "0X 3C 7B 43C 64A 72C 104B 125C 143E 148F 173B 194X 240F 244B 248C 283B 290G 297E 311F 325X",
  41: "0X 3F 14C 35H 66E 74F 113B 169X 220C 226F 253E 267B 281C 295B 302C 323A 331C 362X",
  42: "0X 6C 18B 25A 36C 40B 44G 51B 58C 72B 117F 124E 145F 152C 159D 173B 208C 229B 243X",
  43: "0X 4B 11C 17B 80X 132F 153B 174G 181E 188B 195C 202A 210D 217B 231A 239C 258B 265C 272H 279X",
  44: "0X 5F 9C 13B 27A 35C 51B 72C 93G 107X 139F 146B 153C 174B 188A 196C 209A 218G 227E 234F 262X",
  45: "0X 3C 29B 48F 81B 109F 137X 180C 190A 198C 205B 211C 232B 267A 275H 279D 297B 304X",
};
// Mouth aperture and rounding. X keeps his relaxed, open smile.
const shapes = {
  A: [0, 0],
  B: [0.21, 0.04],
  C: [0.73, 0],
  D: [1.15, 0.09],
  E: [0.68, 0.7],
  F: [0.31, 1],
  G: [0.09, 0.1],
  H: [0.55, 0.05],
  X: [1, 0],
};
const tracks = new Map(
  Object.entries(timings).map(([id, line]) => [
    Number(id),
    line
      .split(" ")
      .map((token) => ({
        time: parseInt(token, 10) / 100,
        shape: shapes[token.at(-1)],
      })),
  ]),
);
export function butcherShape(id, seconds) {
  const track = tracks.get(id);
  if (!track || !Number.isFinite(seconds)) return null;
  let i = 0;
  while (i + 1 < track.length && track[i + 1].time <= seconds) i++;
  const current = track[i],
    next = track[i + 1];
  if (!next) return current.shape;
  // Anticipate each consonant, reaching full closure on its recorded onset.
  const blend = Math.min(0.062, (next.time - current.time) * 0.8);
  const t = Math.max(0, 1 - (next.time - seconds) / blend);
  const w = t * t * (3 - 2 * t);
  return current.shape.map((v, k) => v + (next.shape[k] - v) * w);
}

// The teeth are painted into the staff atlas. Remap just the lip region
// around the upward-curving smile. Leave the original texels alone at rest.
export function butcherMouth(material) {
  const aperture = { value: 1 },
    round = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lipA = aperture;
    shader.uniforms.roundness = round;
    shader.fragmentShader =
      "uniform float lipA;uniform float roundness;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
    if (lipA == 1. && roundness == 0.) {
      #include <map_fragment>
    } else {

      vec2 coords=vMapUv*vec2(1536.,1024.)-vec2(384.,454.);
      float influence=1.-smoothstep(80.,128.,abs(coords.x));
      influence*=1.-smoothstep(44.,85.,abs(coords.y));
      float u=coords.x*(1.+roundness*.36*influence);
      float bend=pow(min(abs(u)*.0102,1.),2.);
      float U=-11.-17.*bend;
      float D=18.-46.*bend;
      float mid=(D+U)*.5;
      float A=mid-(mid-U)*(.027+lipA*.973);
      float B=mid+(D-mid)*(.027+lipA*.973);
      float y=coords.y;
      float sy=y<A?y+(U-A):y>B?y+(D-B):mix(U,D,(y-A)/max(.01,B-A));
      sy=mix(y,sy,influence);
      vec2 uvVoice=(vec2(u,sy)+vec2(384.,454.))/vec2(1536.,1024.);
      vec4 faceColor=texture2D(map,uvVoice);
     float inner=(1.-smoothstep(.72,1.,abs(u/94.)))*influence;
     float aperture=smoothstep(A-.3,A+1.6,y)*(1.-smoothstep(B-1.6,B+.3,y));
     float dark=(1.-smoothstep(.09,.40,lipA))*.91 + roundness*.45;
     faceColor.rgb=mix(faceColor.rgb,vec3(.023,.003,.001),inner*aperture*clamp(dark,0.,1.));
     float seal=(1.-smoothstep(0.,.17,lipA))*(1.-smoothstep(.45,1.8,abs(y-mid)));
     faceColor.rgb=mix(faceColor.rgb,vec3(.048,.007,.004),inner*seal);

      diffuseColor *= faceColor;
    }
  `,
      );
  };
  return (shape, energy) => {
    if (shape) {
      [aperture.value, round.value] = shape;
    } else if (energy > 0) {
      aperture.value = 0.09 + energy;
      round.value = 0.35 * (1 - energy);
    } else {
      aperture.value = 1;
      round.value = 0;
    }
  };
}
