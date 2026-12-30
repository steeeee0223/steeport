uniform sampler2D land;
varying vec2 atlas;
varying vec3 surface;
varying vec3 eye;

float landDots(float rows, float facing) {
  float row = floor(atlas.y * rows);
  float latitude = (row + 0.5) / rows;
  float columns = max(1.0, round(2.0 * rows * sin(latitude * 3.14159265)));
  float offset = mod(row, 2.0) * 0.5;
  float column = floor(atlas.x * columns + offset);
  vec2 center = vec2((column + 0.5 - offset) / columns, latitude);
  vec2 cell = (atlas - center) * vec2(columns, rows);
  float coverage = textureLod(land, center, 0.8).r;

  float blur = clamp(length(fwidth(atlas) * vec2(columns, rows)) * 0.38, 0.025, 0.42);
  float dots = 1.0 - smoothstep(0.245 - blur, 0.245 + blur, length(cell));
  return coverage * mix(0.19, dots, smoothstep(0.03, 0.33, facing));

}

void main() {
  vec3 n = normalize(surface);
  float facing = clamp(dot(n, normalize(eye)), 0.0, 1.0);
  float light = smoothstep(-0.65, 1.0, dot(n, normalize(vec3(-0.58, 0.82, 0.46))));
  float edge = 1.0 - facing;
  float detail = 1.0 - smoothstep(1.8, 2.65, length(cameraPosition));
  float dots = mix(landDots(232.0, facing), landDots(464.0, facing), detail);
  vec3 ocean = mix(vec3(0.002, 0.004, 0.016), vec3(0.015, 0.052, 0.155), light);
  vec3 ink = mix(vec3(0.06, 0.17, 0.44), vec3(0.28, 0.72, 1.0), light);
  vec3 color = ocean + dots * ink;
  color += vec3(0.025, 0.12, 0.48) * pow(edge, 2.6);
  color += vec3(0.20, 0.52, 0.85) * pow(edge, 8.0) * (0.3 + light);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
