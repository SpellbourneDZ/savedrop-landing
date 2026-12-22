varying vec3 vNormalView;
varying vec3 vLocal;
varying vec3 vNormalLocal;
varying vec3 vView;
uniform vec3 keyLight;
uniform float night;
uniform int finish;

const vec3 view = vec3(0.,0.,1.);

// Отражения мягких источников в студии. Положение основного света следует за курсором.
float shine(vec3 ray,vec3 dir,float power) {
  return pow(max(0.,dot(ray,normalize(dir))),power);
}
vec3 reflections(vec3 ray) {
  vec3 softbox = vec3(.91,.97,1.)*shine(ray,keyLight,18.);
  softbox += vec3(.42,.88,1.)*shine(ray,vec3(-1.,.04,-.23),22.);
  softbox += vec3(1.,.64,.96)*shine(ray,vec3(.87,-.31,-.34),38.);
  return softbox;
}

// Пересечение преломлённого луча с дном или наклонной стенкой клавиши.
float pathLength(vec3 dir) {
  vec4 origin = vec4(vLocal.xy,-vLocal.xy);
  vec4 wall = (.457-.206*vLocal.z-origin)/max(vec4(.0001),vec4(dir.xy,-dir.xy)+.206*dir.z);
  float bottom = (.26+vLocal.z)/max(.0001,-dir.z);
  return max(0.,min(bottom,min(min(wall.x,wall.y),min(wall.z,wall.w))));
}

// Тёмные стенки, прозрачная кромка и светлый рассеиватель отделены от объёмного знака.
float band(float x, float center, float width) {
  float d = (x-center)/width;
  return exp(-d*d);
}

vec4 crystal(vec3 n,vec3 ray,float edge,vec3 highlights) {
  if (!gl_FrontFacing) {
    return vec4(vec3(.085,.17,.052)+.19*highlights+.28*edge,.65);
  }
  vec3 local = normalize(vNormalLocal);
  vec3 dir = refract(-normalize(vView),local,1./1.465);
  float depth = pathLength(dir);
  vec3 exitPoint = vLocal+dir*depth;
  float h = (vLocal.z+.26)/.51;
  float across = min(abs(vLocal.x),abs(vLocal.y))/(.45-.206*vLocal.z);
  float face = smoothstep(.47,.95,local.z);
  float corner = smoothstep(.68,.95,across);
  float reflectedEdge = max(abs(exitPoint.x),abs(exitPoint.y));
  float light = clamp(.48+.48*dot(n,keyLight),0.,1.);

  // Тонированное стекло. Световые полосы смещаются в зависимости от длины луча,
  // поворота клавиши и положения источника, сохраняя тёмное основание.
  vec3 lime = vec3(.8,1.,.341);
  vec3 olive = mix(vec3(.095,.185,.054),vec3(.075,.143,.047),night);
  vec3 wall = olive + vec3(.067,.098,.047)*(1.-h+light);
  wall *= 1.12-.33*corner-.25*depth;
  float panel = h+.19*ray.y-.09*across;
  wall += vec3(.20,.36,.12)*smoothstep(.42,.55,panel)*(1.-smoothstep(.68,.77,panel))*(1.-corner);
  wall += vec3(.08,.14,.04)*band(h,.19,.09);
  wall += vec3(.28,.44,.17)*band(reflectedEdge,.407,.019);
  wall += lime*(.6*band(h,.044,.017)+.24*band(h,.94,.045));
  wall += vec3(.38,.47,.32)*band(across,.805+.065*ray.x,.025);
  wall += vec3(.62,.85,.41)*band(across,.92,.019)*(.25+.75*light);

  // На лицевой грани под отражениями остаются видны вставки и подсветка.
  vec3 glint = highlights*.61 + vec3(.40,.52,.33)*edge;
  glint += vec3(.62,.78,.48)*band(local.z,.76,.105)*(.31+.69*light);
  glint += vec3(.96,1.,.85)*band(dot(ray,normalize(vec3(.3,1.,.4))),.6,.062)*.36;
  float gloss = clamp(max(glint.r,max(glint.g,glint.b)),0.,1.);
  vec3 clear = mix(lime,vec3(1.,1.,.95),gloss);
  vec3 col = mix(wall+glint,clear,face);
  float alpha = mix(.94,.045+.58*gloss,face);
  return vec4(col,alpha);
}

void main() {
  vec3 n = normalize(vNormalView);
  vec3 ray = reflect(-view,n);
  float edge = pow(1.-abs(n.z),3.);
  vec3 highlights = reflections(ray);
  if (finish==1) {
    gl_FragColor = crystal(n,ray,edge,highlights);
    return;
  }
  float key = max(0.,dot(n,keyLight));
  float sky = .5+.5*n.y;
  float facing = max(n.z,0.);
  if (finish==10) {
    float falloff = smoothstep(-.36,.32,.19*vLocal.x+.81*vLocal.y);
    vec3 plate = mix(vec3(.46,.79,.19),vec3(.8,1.,.341),smoothstep(.0,.6,falloff));
    plate += vec3(.09,.006,.13)*falloff;
    plate += vec3(.045,.065,.037)*(key-.5);
    gl_FragColor = vec4(plate*(1.-.045*night),1.);
    return;
  }
  if (finish==3) {
    float bevel = 1.-smoothstep(.38,.97,vNormalLocal.z);
    vec3 smoke = mix(vec3(.037,.096,.06),vec3(.15,.26,.12),sky);
    smoke += bevel*(vec3(.10,.19,.08)*key+highlights*.37);
    gl_FragColor = vec4(smoke,1.);
    return;
  }
  float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
  vec3 ivory = vec3(.46,.46,.54)+vec3(.105,.12,.14)*sky
             + vec3(.21,.21,.17)*facing+vec3(.18,.16,.135)*key;
  ivory += vec3(.015,.074,.11)*max(-n.x,0.)+vec3(.10,.024,.085)*max(n.x,0.);
  vec3 moonlight = vec3(.18,.22,.35)+vec3(.11,.18,.27)*sky
                 + vec3(.24,.23,.22)*facing+vec3(.32,.33,.31)*key;
  moonlight += vec3(.07,.22,.31)*max(-n.x,0.)+vec3(.22,.08,.23)*max(n.x,0.);
  vec3 col = mix(ivory,moonlight,night);
  col += highlights*.13 + vec3(.13,.21,.29)*edge+grain*.017;
  // Координаты мыши квантизованы, высоту в локальном пространстве используем только для клавиш.
  if (finish<4) col += .05*vLocal.z;
  col = min(col,.87)+.13*(1.-exp(-max(col-.87,0.)/.13));
  if (finish==2) col = vec3(.076,.097,.18)+highlights*.05;  // буква

  if (finish==4) col = vec3(.11,.13,.19)+.13*key;           // стыки
  if (finish==5) col = vec3(.075,.085,.12)+.08*sky;        // подошва
  if (finish==6) col = vec3(.10,.12,.17)+.14*key+.07*sky+.13*highlights; // колёсико
  if (finish==7) col = col*.76+.22*highlights; // боковые кнопки
  if (finish==8) col = mix(col,vec3(.96,.975,1.),.12+.10*night); // белый пластик
  if (finish==9) col *= .68+.08*sky;
  gl_FragColor = vec4(col,1.);
}
