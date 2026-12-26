/* Náhled obkladu: fotorealistické osvětlení místnosti je předpočítané,
   dlaždice kreslí shader ve skutečném měřítku. */
(function () {
  'use strict';
  var FORMATS = [
    { id: '10x10', name: '10 × 10 cm', w: 0.10, h: 0.10 },
    { id: '7x30', name: '7,5 × 30 cm', w: 0.30, h: 0.075 },
    { id: '30x60', name: '30 × 60 cm', w: 0.60, h: 0.30 },
    { id: '60x60', name: '60 × 60 cm', w: 0.60, h: 0.60 },
    { id: '60x120', name: '60 × 120 cm', w: 1.20, h: 0.60 }
  ];
  var PATTERNS = [
    { id: 'strih', name: 'Na střih' },
    { id: 'vazba', name: 'Na vazbu' },
    { id: 'svisle', name: 'Svisle' },
    { id: 'stromecek', name: 'Stromeček' }
  ];
  // css = barva vzorku, ren = barva pro vykreslení, dále proměnlivost odstínu, lesk, nerovnost glazury, textura (0 nic, 1 mramor, 2 beton)
  var COLORS = [
    { name: 'Bílá', css: '#f1efea', v: 0.035, gl: 1, tilt: 1, tex: 0 },
    { name: 'Písková', css: '#d3bfa3', v: 0.07, gl: 0.8, tilt: 1, tex: 0 },
    { name: 'Šalvějová', css: '#94a68c', v: 0.13, gl: 1, tilt: 1, tex: 0 },
    { name: 'Petrolejová', css: '#1f5560', v: 0.26, gl: 1.1, tilt: 1, tex: 0 },
    { name: 'Hořčicová', css: '#e3a90c', ren: '#d38a10', v: 0.12, gl: 1, tilt: 1, tex: 0 },
    { name: 'Antracitová', css: '#3b3a3b', v: 0.16, gl: 0.8, tilt: 0.7, tex: 0 },
    { name: 'Mramor', css: '#eae8e5', v: 0.02, gl: 0.9, tilt: 0, tex: 1 },
    { name: 'Beton', css: '#a6a19b', v: 0.05, gl: 0.35, tilt: 0, tex: 2 }
  ];
  var GROUTS = [
    { name: 'Bílá', css: '#eeebe6' }, { name: 'Šedá', css: '#a09a94' },
    { name: 'Antracitová', css: '#373333' }, { name: 'Hořčicová', css: '#dba40a', ren: '#cf8a12' }
  ];
  function allowed(f, p) {
    if (f === 0 || f === 3) return p < 2;
    if (f === 4) return p < 3;
    return true;
  }

  var VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = `#version 300 es
precision highp float;precision highp int;
uniform sampler2D uA,uG,uM,uW;uniform vec2 uRes;uniform vec4 uCrop;uniform float uTw,uTf;
uniform vec4 uGeo[4];   // sirka, vyska, skladba, posun rady
uniform vec4 uCol[4];   // barva + promenlivost
uniform vec4 uMat[4];   // lesk, nerovnost, textura, -
uniform vec3 uGr[4];
out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
const float R=.70710678;
void tile(vec2 p,vec4 g,out vec2 lp,out vec2 hs,out vec2 id,out vec2 c){
  vec2 s=g.xy;
  if(g.z>2.5){
    float W=s.y;float n=floor(s.x/s.y+.5);
    vec2 q=vec2(p.x+p.y,p.y-p.x)*R/W;vec2 ij=floor(q);
    float m=mod(ij.x-ij.y,2.*n);vec2 cc;
    if(m<n){id=vec2(ij.x-m,ij.y);cc=id+vec2(n,1.)*.5;hs=vec2(n,1.)*.5*W;}
    else{id=vec2(ij.x,ij.y-(2.*n-1.-m));cc=id+vec2(1.,n)*.5;hs=vec2(1.,n)*.5*W;id+=.37;}
    lp=(q-cc)*W;cc*=W;c=vec2(cc.x-cc.y,cc.x+cc.y)*R;return;
  }
  if(g.z>1.5)s=s.yx;
  float row=floor(p.y/s.y);float sh=g.z>.5&&g.z<1.5?row*g.w*s.x:0.;
  id=vec2(floor((p.x-sh)/s.x),row);c=(id+.5)*s+vec2(sh,0.);lp=p-c;hs=s*.5;
}
vec3 stone(vec3 col,float tex,vec2 lp,vec2 id){
  if(tex>1.5){vec2 q=lp*3.+h1(id)*40.;float f=fb(q*1.3);return col*(.8+.4*f+.05*ns(lp*160.));}
  if(tex>.5){vec2 q=lp*1.5+vec2(h1(id),h1(id+7.))*30.;q=mat2(.8,.6,-.6,.8)*q;float w=fb(q*1.6);
    float v=abs(fb(q*vec2(1.1,2.2)+w*2.2)-.5);float k=1.-smoothstep(0.,.055,v);float v2=1.-smoothstep(0.,.02,abs(fb(q*4.+w*3.)-.5));
    return col*(1.-.10*fb(q*3.))*mix(vec3(1.),vec3(.40,.39,.385),k*.9*smoothstep(.3,.6,w)+v2*.22);}
  return col;
}
float ord(vec2 c,bool fl){return fl?clamp((-c.y*.35+(c.x+3.5)*.16)/1.7,0.,1.):clamp((c.y*.75+(c.x+.4)*.35)/3.2,0.,1.);}
vec3 shade(int k,vec2 p,vec2 fw,vec3 D,vec2 uv,bool fl,float T,out float laid){
  vec2 lp,hs,id,c;tile(p,uGeo[k],lp,hs,id,c);
  float oo=(ord(c,fl)+h1(id+3.)*.05)*1.5;float a=T-oo;laid=a;
  float pop=smoothstep(0.,.2,a);
  float gw=fl?.0024:.0019;
  vec2 e=hs*mix(.86,1.,pop)-gw-abs(lp);
  vec2 f=uGeo[k].z>2.5?vec2((fw.x+fw.y)*.6):fw;
  vec2 cv=clamp(e/f+.5,0.,1.);float cov=cv.x*cv.y;
  float hh=h1(id+.5);
  vec3 col=uCol[k].rgb*(1.+(hh-.5)*2.*uCol[k].a);
  col=stone(col,uMat[k].z,lp,id);
  float small=smoothstep(.35,.12,hs.x);
  if(uMat[k].z<.5)col*=1.+(ns(lp*38.+id*9.)-.5)*uCol[k].a*small*1.1;
  float fine=1.-smoothstep(.003,.009,max(f.x,f.y));
  float bev=(1.-smoothstep(0.,.006,e.x))*sign(lp.x)+(1.-smoothstep(0.,.006,e.y))*sign(lp.y);
  vec2 t=(vec2(h1(id+1.7),h1(id+9.1))-.5)*.05*uMat[k].y*small;
  vec3 G=texture(uG,uv+t).rgb;G=pow(G,vec3(2.2))*2.5;
  vec3 tl=D*col*(1.+.10*bev*fine)+G*uMat[k].x*(1.+.6*bev*fine*small);
  tl*=1.+.5*(1.-pop);
  vec3 gr=D*uGr[k]*.86;
  // lepidlo pod dlazdici, dokud neni zasparovano
  float s=fl?p.y:p.y+.006*sin(p.x*5.);float am=1.-smoothstep(.006,.016,fl?fw.y:fw.x);
  vec3 gl=D*vec3(.27,.235,.205)*(1.+am*.42*sin(s*6.2832/.024)+.18*(fb(p*3.)-.5));
  gr=mix(gl,gr,smoothstep(.45,.8,a));
  return mix(mix(gr,tl,cov),gl,1.-step(.0001,a));
}
vec3 tone(vec3 a){a*=.92;a=a*(2.51*a+.03)/(a*(2.43*a+.59)+.14);return pow(clamp(a,0.,1.),vec3(1./2.2));}
void main(){
  vec2 q=gl_FragCoord.xy/uRes;q.y=1.-q.y;vec2 uv=uCrop.xy+q*uCrop.zw;
  vec3 A=pow(texture(uA,uv).rgb,vec3(2.2))*2.5;vec3 G=pow(texture(uG,uv).rgb,vec3(2.2))*2.5;
  vec2 M=texture(uM,uv).rg;vec3 W=pow(texture(uW,uv).rgb,vec3(2.2))*2.5;vec3 D=max(W-G,0.)/.8;
  float nx=(uv.x*2.-1.)*.696,sl=(1.-2.*uv.y)*.3915-.05568;
  vec2 pw=vec2(nx*4.6+.4,1.25+sl*4.6);float t=1.25/max(-sl,.02);vec2 pf=vec2(nx*t+.4,-4.6+t);
  vec2 fw=fwidth(pw),ff=fwidth(pf);
  vec3 r=A*(1.-min(M.r+M.g,1.));
  if(M.r>.004){float l;vec3 c=shade(0,pw,fw,D,uv,false,uTw,l);
    if(l<0.&&uTw<2.6&&uGeo[1].x>0.){float l2;vec2 a,b,i,cc;tile(pw,uGeo[1],a,b,i,cc);if(uTw+.32-ord(cc,false)*1.5<0.)c=shade(1,pw,fw,D,uv,false,9.,l2);}
    r+=c*M.r;}
  if(M.g>.004){float l;vec3 c=shade(2,pf,ff,D,uv,true,uTf,l);
    if(l<0.&&uTf<2.6&&uGeo[3].x>0.){float l2;vec2 a,b,i,cc;tile(pf,uGeo[3],a,b,i,cc);if(uTf+.32-ord(cc,true)*1.5<0.)c=shade(3,pf,ff,D,uv,true,9.,l2);}
    r+=c*M.g;}
  o=vec4(tone(r),1.);
}`;

  function hex(h) {
    return [1, 3, 5].map(function (i) { var x = parseInt(h.substr(i, 2), 16) / 255; return Math.pow(x, 2.2); });
  }

  function Studio(canvas, opts) {
    var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: !!opts.keep, powerPreference: 'high-performance' });
    if (!gl) return null;
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }
    var P = gl.createProgram();
    gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(P)); return null; }
    gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.bindAttribLocation(P, 0, 'a'); var loc = gl.getAttribLocation(P, 'a');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['uA', 'uG', 'uM', 'uW', 'uRes', 'uCrop', 'uTw', 'uTf', 'uGeo', 'uCol', 'uMat', 'uGr'].forEach(function (n) { U[n] = gl.getUniformLocation(P, n); });

    var rooms = {}, room = null, cur = {}, prev = {}, t0 = { wall: -99, floor: -99 }, raf = 0, focus = [1, 0.6];
    var still = opts.still;

    function loadScript(name) {
      return new Promise(function (ok, no) {
        if (window.SCENES && window.SCENES[name]) return ok();
        var s = document.createElement('script'); s.src = 'assets/js/scene-' + name + '.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s);
      });
    }
    function tex(src) {
      return new Promise(function (ok, no) {
        var i = new Image(); i.onload = function () {
          var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
          gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i);
          [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
          ok(t);
        }; i.onerror = no; i.src = src;
      });
    }
    function load(name) {
      if (!rooms[name]) rooms[name] = loadScript(name).then(function () {
        var s = window.SCENES[name]; return Promise.all([tex(s.a), tex(s.g), tex(s.m), tex(s.w)]);
      });
      return rooms[name];
    }
    function crop() {
      var W = canvas.width, H = canvas.height, ar = W / H / (16 / 9);
      var w = Math.min(1, ar), h = Math.min(1, 1 / ar);
      return [(1 - w) * focus[0], (1 - h) * focus[1], w, h];
    }
    function put(k, c, none) {
      var f = FORMATS[c.f], col = COLORS[c.c], rgb = hex(col.ren || col.css);
      geo.set([none ? 0 : f.w, f.h, c.p, c.f === 4 ? 1 / 3 : 0.5], k * 4);
      cols.set([rgb[0], rgb[1], rgb[2], col.v], k * 4);
      mats.set([col.gl, col.tilt, col.tex, 0], k * 4);
      grs.set(hex(GROUTS[c.g].ren || GROUTS[c.g].css), k * 3);
    }
    var geo = new Float32Array(16), cols = new Float32Array(16), mats = new Float32Array(16), grs = new Float32Array(12);
    function draw(now) {
      raf = 0; if (!room) return;
      var tw = (now - t0.wall) / 1000, tf = (now - t0.floor) / 1000;
      gl.viewport(0, 0, canvas.width, canvas.height);
      room.forEach(function (t, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
      gl.uniform1i(U.uA, 0); gl.uniform1i(U.uG, 1); gl.uniform1i(U.uM, 2); gl.uniform1i(U.uW, 3);
      gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform4fv(U.uCrop, crop());
      gl.uniform1f(U.uTw, still ? 9 : Math.min(9, tw)); gl.uniform1f(U.uTf, still ? 9 : Math.min(9, tf));
      put(0, cur.wall); put(1, prev.wall || cur.wall, !prev.wall); put(2, cur.floor); put(3, prev.floor || cur.floor, !prev.floor);
      gl.uniform4fv(U.uGeo, geo); gl.uniform4fv(U.uCol, cols); gl.uniform4fv(U.uMat, mats); gl.uniform3fv(U.uGr, grs);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still && (tw < 2.8 || tf < 2.8)) kick();
    }
    function kick() { if (!raf) raf = requestAnimationFrame(draw); }
    function size() {
      var r = canvas.getBoundingClientRect(), d = opts.dpr || Math.min(window.devicePixelRatio || 1, 2);
      var k = Math.min(1, Math.sqrt(3.2e6 / Math.max(1, r.width * r.height * d * d))); if (opts.dpr) k = 1;
      var w = Math.round(r.width * d * k), h = Math.round(r.height * d * k);
      if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
      kick();
    }
    if (window.ResizeObserver) new ResizeObserver(size).observe(canvas); else window.addEventListener('resize', size);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); room = null; if (opts.onlost) opts.onlost(); });

    return {
      room: function (name) { return load(name).then(function (t) { room = t; size(); }); },
      preload: load,
      set: function (surface, c, delay) {
        prev[surface] = cur[surface]; cur[surface] = Object.assign({}, c);
        t0[surface] = performance.now() + (delay || 0); kick();
      },
      focus: function (x, y) { focus = [x, y]; kick(); },
      kickThen: function (fn) { requestAnimationFrame(function (n) { if (!room) return; draw(n); fn(); }); },
      still: function (v) { still = v; kick(); },
      time: function (s) { t0.wall = t0.floor = performance.now() - s * 1000; kick(); },
      // která plocha je pod kurzorem
      pick: function (ev) {
        var r = canvas.getBoundingClientRect(), c = crop();
        var x = c[0] + (ev.clientX - r.left) / r.width * c[2], y = c[1] + (ev.clientY - r.top) / r.height * c[3];
        var sl = (1 - 2 * y) * 0.3915 - 0.05568;
        if (x > 0.437 && 1.25 + sl * 4.6 > 0) return 'wall';
        return 1.25 + sl * 4.3 < 0 ? 'floor' : null;
      }
    };
  }
  window.Tiles = { FORMATS: FORMATS, PATTERNS: PATTERNS, COLORS: COLORS, GROUTS: GROUTS, allowed: allowed, Studio: Studio };
})();
