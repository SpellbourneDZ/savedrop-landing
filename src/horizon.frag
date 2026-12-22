// Horizon, GradFlow — Meer Bahadin (MIT, /gradflow-license.txt).
// Лаймовая волна над ссылками и светлая полоса вдоль нижнего края.
varying vec2 screenUV;
uniform float time;
uniform float aspect;
uniform float footerHeight;
uniform vec3 pointer;
uniform vec3 base;
uniform vec3 accent;

// Настройки Motion в GradFlow.
const float speed = 3.0;
const float scale = 1.5;
const float noiseAmount = 0.30;

void main() {
  vec2 uv = screenUV;
  vec2 delta = uv-pointer.xy;
  delta.x *= aspect;
  uv -= (uv-pointer.xy)*(.4*pointer.z*exp(-7.*dot(delta,delta)));

  // Волна остаётся над навигацией, даже когда ссылки переносятся в столбец.
  float x = uv.x-.5;
  float y = uv.y < footerHeight
    ? .16*uv.y/footerHeight
    : .16+.84*(uv.y-footerHeight)/(1.-footerHeight);
  float phase = time*speed;
  float t = phase*.5;
  float rise = .42*scale;
  float body = rise+.15*sin(2.6*x+.5*t+.7)+.04*sin(5.3*x-.35*t);
  float hot = rise*.32+.1*sin(2.1*x-.4*t+2.2)+.03*sin(4.7*x+.3*t);
  float glow = 1.-smoothstep(body-.30,body+.34,y);
  float core = 1.-smoothstep(hot-.20,hot+.26,y);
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
  float grain = fract(sin(dot(screenUV*200.+phase*.1,vec2(12.9898,78.233)))*43758.5453);
  color *= 1.-noiseAmount*.4*(1.-grain);
  // Плавный стык с фоном раздела вопросов.
  gl_FragColor = vec4(mix(base,color,smoothstep(0.,.16,1.-screenUV.y)),1.);
}
