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
  vec4 wall = (.45-.206*vLocal.z-origin)/max(vec4(.0001),vec4(dir.xy,-dir.xy)+.206*dir.z);
  float bottom = (.26+vLocal.z)/max(.0001,-dir.z);
  return min(bottom,min(min(wall.x,wall.y),min(wall.z,wall.w)));
}

vec4 crystal(vec3 n,vec3 ray,float edge,vec3 highlights) {
  if (!gl_FrontFacing) {
    vec3 back = mix(vec3(.24,.83,.62),vec3(.03,.46,.39),night);
    return vec4(back+.38*highlights+.24*edge,.49);
  }
  vec3 dir = refract(-normalize(vView),normalize(vNormalLocal),.69);
  float depth = pathLength(dir);
  vec3 exitPoint = vLocal+dir*depth;
  float border = max(abs(exitPoint.x),abs(exitPoint.y));
  float rim = smoothstep(.44,.505,border);
  float light = clamp(.43+.56*dot(n,keyLight),0.,1.);
  vec3 body = mix(vec3(.46,.93,.78),vec3(.09,.65,.56),night);
  vec3 tint = mix(vec3(.016,.44,.33),vec3(.008,.20,.21),night);
  vec3 col = mix(body,tint,clamp(depth*.34+rim*.64,0.,1.));
  col *= .72+.32*light;
  float face = smoothstep(.32,.85,vNormalLocal.z);
  float h = (vLocal.z+.26)/.52;
  float across = min(abs(vLocal.x),abs(vLocal.y))/(.45-.206*vLocal.z);
  float bevel = min(h,1.-h);
  float sides = smoothstep(.61,.96,across);
  float soft = smoothstep(.025,.38,bevel);
  float reflection = h+.26*across+.12*ray.x;
  // Отражённое небо, нижняя грань и свет, собранный вдоль скруглений.
  vec3 wall = mix(tint,body,.18+.66*soft-.22*sides);
  wall += vec3(.31,.18,.45)*exp(-23.*pow(abs(reflection-.56),2.));
  wall += vec3(.39,.66,.54)*exp(-330.*pow(abs(reflection-.30),2.));
  wall += vec3(.71,.91,.80)*exp(-970.*pow(abs(bevel-.081),2.));
  wall += vec3(.31,.47,.42)*exp(-120.*pow(abs(across-.78),2.));
  col += vec3(.18,.20,.21)*smoothstep(.43,1.,n.z);
  col += vec3(.15,.16,.18)*pow(clamp(dot(n,normalize(vec3(-.2,.27,1.))),0.,1.),12.);
  col = mix(wall,col,face);
  float borderLight = exp(-680.*pow(abs(max(abs(vLocal.x),abs(vLocal.y))-.36),2.));
  col += face*borderLight*vec3(.19,.27,.25);
  col += highlights*(.95-.68*face) + edge*vec3(.42,.65,.64);
  return vec4(col,clamp(.44+.34*face+.22*sides+.36*length(highlights),.0,.97));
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
  if (finish==3) col = vec3(.026,.126,.112)+highlights*.08; // знаки
  if (finish==4) col = vec3(.11,.13,.19)+.13*key;           // стыки
  if (finish==5) col = vec3(.075,.085,.12)+.08*sky;        // подошва
  if (finish==6) col = vec3(.10,.12,.17)+.14*key+.07*sky+.13*highlights; // колёсико
  if (finish==7) col = col*.76+.22*highlights; // боковые кнопки
  if (finish==8) col = mix(col,vec3(.96,.975,1.),.12+.10*night); // белый пластик
  if (finish==9) col *= .68+.08*sky;
  gl_FragColor = vec4(col,1.);
}
