// Horizon, GradFlow — Meer Bahadin (MIT, /gradflow-license.txt).
// Лаймовая волна над ссылками и светлая полоса вдоль нижнего края.
varying vec2 screenUV;
uniform float time;
uniform float aspect;
uniform float footerHeight;
uniform vec3 pointer;
uniform vec3 base;
uniform vec3 accent;

void main() {
  vec2 uv = screenUV;
  vec2 delta = uv-pointer.xy;
  delta.x *= aspect;
  uv -= (uv-pointer.xy)*(.32*pointer.z*exp(-7.*dot(delta,delta)));

  // Волна остаётся над навигацией, даже когда ссылки переносятся в столбец.
  float x = uv.x-.5;
  float y = uv.y < footerHeight
    ? .16*uv.y/footerHeight
    : .16+.84*(uv.y-footerHeight)/(1.-footerHeight);
  float t = time*.25;
  float body = .405+.12*sin(2.6*x+.5*t+.7)+.035*sin(5.3*x-.35*t);
  float hot = .1+.075*sin(2.1*x-.4*t+2.2)+.025*sin(4.7*x+.3*t);
  float glow = 1.-smoothstep(body-.30,body+.34,y);
  float core = 1.-smoothstep(hot-.19,hot+.21,y);
  glow *= glow;
  core *= core;

  // Сохраняем контраст подписи даже в самой высокой точке волны.
  float height = (screenUV.y-footerHeight)/(1.-footerHeight);
  float offset = (screenUV.x-.5)*min(aspect,1.8);
  float center = exp(-1.85*offset*offset);
  float fade = 1.-mix(.93,.5,base.g)*center*smoothstep(-.04,.245,height);
  glow *= fade;
  core *= fade;

  vec3 color = mix(base,accent,glow);
  color = mix(color,vec3(1.,1.,.88),core*.97);
  float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
  gl_FragColor = vec4(color+grain*.022*smoothstep(.0,.32,glow),1.);
}
