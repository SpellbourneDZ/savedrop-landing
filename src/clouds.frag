precision highp float;
precision highp sampler3D;

varying vec2 screenUV;
uniform sampler3D field;
uniform float time;
uniform float night;
uniform float aspect;
uniform bool horizon;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}

vec3 sky(vec2 uv) {
  float h = clamp(uv.y,0.,1.);
  vec3 top = horizon ? vec3(.58,.78,1.) : vec3(.33,.66,.99);
  vec3 bottom = horizon ? vec3(1.,.79,.72) : vec3(.75,.95,1.);
  vec3 daylight = mix(bottom,top,smoothstep(horizon ? .32 : .04,1.15,h));
  vec3 dusk = mix(vec3(.035,.25,.49), vec3(.003,.034,.093),smoothstep(.08,1.0,h));
  vec2 p = (uv-vec2(.79,.64))*vec2(aspect,1.);
  if(horizon) {
    daylight += vec3(.13,.105,.05)*exp(-2.2*length(p+vec2(.0,.22)));
    dusk += vec3(.04,.12,.17)*exp(-20.*abs(h-.39));
    float arc = h-.44-.20*pow(abs(uv.x-.52),1.6)-.012*sin(uv.x*11.+time*.09);
    dusk += vec3(.018,.21,.16)*exp(-abs(arc)*37.)*(1.-smoothstep(.0,.54,uv.x));
    if(aspect < 1.15) p = (uv-vec2(.84,.80))*vec2(aspect,1.);
    float d = length(p);
    float moon = (1.-smoothstep(.031,.034,d))*smoothstep(.033,.035,length(p+vec2(.009,-.007)));
    dusk += vec3(.88,.97,1.)*(moon+.24*exp(-d*32.));
  }
  vec2 stars = uv*vec2(aspect,1.)*35.;
  float star = hash(floor(stars));
  dusk += vec3(.65,.82,1.) * smoothstep(.84,1.,star)*.86*
          exp(-820.*dot(fract(stars)-.5,fract(stars)-.5));
  return mix(daylight,dusk,night);
}

// Плотность в мировых координатах. Движение ветра и конвекция не зависят от освещения.
float density(vec3 p, bool fine) {
  float cap;
  if (horizon) {
    cap = .19+.052*sin(2.4*p.x+1.9*p.z)+.065*smoothstep(.7,1.6,abs(p.x));
  } else {
    float edge = abs(p.x);
    cap = .11+.25*smoothstep(.20,.61,edge)+.29*smoothstep(.54,.86,edge);
    cap -= .062*p.x+1.09*(p.z-.63)*(p.z-.63);
  }
  float d = cap-p.y;
  if (d < -.31) return 0.;
  vec3 q = p+vec3(.065*sin(time*.089)+.025*p.z*sin(time*.115),.012*cos(time*.13),time*.002);
  vec2 a = texture(field,q*.48+vec3(.23,.0,.58)).rg;
  vec2 b = texture(field,q*1.27+a.g*.13).rg;
  d += .36*(a.r-.52)+.31*(a.g-.5)+.186*(b.r-.54)+.12*(b.g-.5);
  if (fine) {
    vec3 f = q*3.22 + b.g*.24 + vec3(0.,-.015*time,0.);
    vec2 c = texture(field,f).rg;
    d += .09*(c.r-.53) + .06*(c.g-.5) + .04*(texture(field,f*2.79+c.g*.1).r-.53);
  }
  return smoothstep(-.018,.039,d);
}

void main() {
  vec2 uv = screenUV;
  vec3 air = sky(uv);
  vec3 rgb = vec3(0.);
  float transmittance = 1.;
  float jitter = hash(gl_FragCoord.xy);
  vec3 light = normalize(vec3(.13,.51,.85));
  vec3 shade = mix(horizon ? vec3(.54,.58,.78) : vec3(.46,.61,.85),vec3(.009,.051,.14),night);
  vec3 lit = mix(horizon ? vec3(1.1,.94,.85) : vec3(1.028,1.02,1.0),
                 horizon ? vec3(.36,.47,.77) : vec3(.47,.75,1.),night);
  float x = uv.x-.5;
  float y = uv.y;
  // На узких экранах камера охватывает больше неба по вертикали.
  float height = mix(.17+(y-.26)*2.12,y,smoothstep(.49,1.22,aspect));
  if ((horizon && y>.56) || (!horizon && height>.53+.63*smoothstep(.12,.48,abs(x)))) {
    gl_FragColor = vec4(air+(jitter-.5)/255.,1.);
    return;
  }
  float z = .012*jitter;
  for (int i=0;i<64;i++) {
    float stepSize = horizon ? .026+.038*z : .019;
    vec3 p;
    if (horizon) {
      p = vec3(x*(.82+.58*z)*clamp(aspect,1.,2.8),.55+(y-.415)*(1.+z),z);
    } else {
      p = vec3(x*(1.55+.24*z), height+.07*z,z);
    }
    float d = density(p,true);
    if (d>.003) {
      float shadow = .38*density(p+light*.023,true)
                   + .55*density(p+light*.068,false)
                   + .80*density(p+light*.155,false)
                   + 1.10*density(p+light*.32,false);
      float sun = exp(-1.65*shadow);
      float bounce = smoothstep(.0,.65,p.y);
      vec3 cloud = mix(shade,lit,.045+.14*bounce+(.91-.13*bounce)*sun);
      cloud += (1.-d)*sun*vec3(.24,.21,.17);
      if (horizon) {
        cloud = mix(cloud,air,1.-exp(-.52*z));
        cloud *= 1.-night*.66*(1.-smoothstep(.03,.44,y));
      } else {
        cloud = mix(cloud,air,.24*z);
      }
      float alpha = 1.-exp(-d*stepSize*26.);
      rgb += transmittance*alpha*cloud;
      transmittance *= 1.-alpha;
      if (transmittance < .01) break;
    }
    z += stepSize;
  }
  gl_FragColor = vec4(rgb+air*transmittance+(jitter-.5)/255.,1.);
}
