/* 3D 화면 마무리: 접촉 그림자(AO), 바닥 반사, 초점 흐림, 빛 번짐, 색 보정.
   tier 3 전부, 2 바닥 반사 제외, 1 색 보정만, 0 후처리 없음. 느린 PC에서는 Kit이 단계를 내린다. */
'use strict';

const Post = (renderer, scene, camera) => {
  const T = THREE, gl = renderer.getContext(), able = gl instanceof WebGL2RenderingContext && !!(renderer.extensions.get('EXT_color_buffer_float') || renderer.extensions.get('EXT_color_buffer_half_float'));
  const half = { type: T.HalfFloatType, depthBuffer: false }, rt = o => new T.WebGLRenderTarget(4, 4, { ...half, ...o });
  const main = rt({ depthBuffer: true, samples: 4 }), ao1 = rt(), ao2 = rt(), b1 = rt(), b2 = rt(), s1 = rt(), s2 = rt(), mirror = rt({ depthBuffer: true, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  main.depthTexture = new T.DepthTexture(4, 4); main.depthTexture.type = T.UnsignedIntType;
  const quad = new T.Mesh(new T.BufferGeometry(), null), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), stage = new T.Scene(); quad.frustumCulled = false; stage.add(quad);
  quad.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const pass = (uniforms, body) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: 'varying vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 uv0;\n' + body });
  const u = v => ({ value: v }), px = new T.Vector2(), inv = new T.Matrix4();

  const AO = pass({ d: u(main.depthTexture), inv: u(inv), px: u(px), R: u(.5), scale: u(1) }, `
    uniform sampler2D d; uniform mat4 inv; uniform vec2 px; uniform float R, scale;
    vec3 at(vec2 p){ vec4 q=inv*vec4(vec3(p,texture2D(d,p).r)*2.-1.,1.); return q.xyz/q.w; }
    void main(){
      vec3 p=at(uv0); if(-p.z>95.){ gl_FragColor=vec4(1.,-p.z,0.,1.); return; }
      vec3 l=p-at(uv0-vec2(px.x,0.)), r=at(uv0+vec2(px.x,0.))-p, b=p-at(uv0-vec2(0.,px.y)), t=at(uv0+vec2(0.,px.y))-p;
      vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r, abs(b.z)<abs(t.z)?b:t));
      float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831, s=0., R2=R*R, rad=min(R*scale/-p.z,.22);
      for(int i=0;i<14;i++){ float k=(float(i)+.5)/14., g=a+k*6.2831*5.; vec2 o=vec2(cos(g)*px.x/px.y,sin(g))*rad*k; vec3 v=at(uv0+o)-p; float vv=dot(v,v), f=max(R2-vv,0.); s+=f*f*f*max((dot(v,n)-.012-.0012*-p.z)/(.01+vv),0.); }
      gl_FragColor=vec4(max(0.,1.-s*5.2*R/(R2*R2*R2*14.)),-p.z,0.,1.);
    }`);
  const SOFT = pass({ t: u(null), dir: u(new T.Vector2()) }, `uniform sampler2D t; uniform vec2 dir; void main(){ vec2 c=texture2D(t,uv0).rg; float s=c.r*.2, w=.2; for(int i=1;i<=4;i++) for(int j=-1;j<=1;j+=2){ vec2 q=texture2D(t,uv0+dir*float(i*j)).rg; float k=(.2-.03*float(i))*max(0.,1.-abs(q.g-c.g)*4./(1.+c.g*.12)); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`);
  const BLUR = pass({ t: u(null), dir: u(new T.Vector2()), cut: u(0) }, `uniform sampler2D t; uniform vec2 dir; uniform float cut; vec3 g(vec2 p){ vec3 c=min(texture2D(t,p).rgb,vec3(6.)); return cut>0.?c*smoothstep(cut,cut+.9,max(c.r,max(c.g,c.b))):c; }
    void main(){ gl_FragColor=vec4(g(uv0)*.227+(g(uv0+dir*1.385)+g(uv0-dir*1.385))*.316+(g(uv0+dir*3.231)+g(uv0-dir*3.231))*.0703,1.); }`);
  const END = pass({ t: u(main.texture), ao: u(ao1.texture), bloom: u(b1.texture), soft: u(s1.texture), focus: u(20), dof: u(0), use: u(1), ex: u(.92), px: u(px) }, `
    uniform sampler2D t, ao, bloom, soft; uniform float focus, dof, use, ex; uniform vec2 px;
    vec3 tone(vec3 c){ float x=min(c.r,min(c.g,c.b)), o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<.76) return c; float d=.24, q=1.-d*d/(p+d-.76); c*=q/p; return mix(c,vec3(q),1.-1./(.15*(p-q)+1.)); }
    void main(){
      vec3 c=texture2D(t,uv0).rgb;
      if(use>.5){ vec2 a=texture2D(ao,uv0).rg; float k=mix(.3,1.,a.r); c*=mix(vec3(k),vec3(1.),vec3(.0,.03,.07)*(1.-k)); float blur=dof*smoothstep(focus*1.35,focus*3.4,a.g); c=mix(c,texture2D(soft,uv0).rgb,blur); c+=texture2D(bloom,uv0).rgb*.22; }
      c=tone(c*ex); c=mix(c,c*c*(3.-2.*c),.32); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(vec3(0.),mix(vec3(l),c,1.03));
      vec2 e=uv0-.5; c*=1.-dot(e,e)*.22; c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
      gl_FragColor=vec4(c+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.,1.);
    }`);
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(stage, flat); };

  /* 바닥 반사: 바닥 아래에서 올려다본 장면을 흐리게 비춘다 */
  const eye = new T.PerspectiveCamera(), refMat = new T.Matrix4(), refOn = u(0), refTex = u(mirror.texture), refU = u(refMat), hide = [], bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  function gloss(mesh, ...others) {
    hide.push(mesh, ...others); const m = mesh.material;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { refTex, refMat: refU, refOn });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 refMat; varying vec4 vRef; varying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wAt=modelMatrix*vec4(transformed,1.); vAt=wAt.xyz; vRef=refMat*wAt;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D refTex; uniform float refOn; varying vec4 vRef; varying vec3 vAt;').replace('#include <opaque_fragment>', `
        if(refOn>.5){ vec2 q=vRef.xy/vRef.w, sp=vec2(.0035,.006); float w=sin(vAt.x*1.7+sin(vAt.z*2.3))*.0012; q+=w; vec3 r=textureLod(refTex,q,2.).rgb*.28; r+=(textureLod(refTex,q+sp,2.4).rgb+textureLod(refTex,q-sp,2.4).rgb+textureLod(refTex,q+vec2(sp.x,-sp.y),2.4).rgb+textureLod(refTex,q+vec2(-sp.x,sp.y),2.4).rgb)*.18;
          float f=mix(.09,.62,pow(1.-abs(normalize(cameraPosition-vAt).y),2.6)); outgoingLight=mix(outgoingLight,r,f); }
        #include <opaque_fragment>`);
    };
  }
  function reflect(look) {
    eye.position.set(camera.position.x, -camera.position.y, camera.position.z); eye.up.set(0, -1, 0); eye.lookAt(look.x, -look.y, look.z); eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrix.elements[8] *= -1; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); eye.updateMatrixWorld();
    refMat.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    const was = hide.map(h => h.visible); hide.forEach(h => { h.visible = false; }); renderer.setRenderTarget(mirror); renderer.render(scene, eye); hide.forEach((h, i) => { h.visible = was[i]; });
  }
  function size(w, h) {
    w = Math.max(4, Math.round(w)); h = Math.max(4, Math.round(h)); const s = (t, k) => t.setSize(Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k)));
    s(main, 1); s(ao1, 2); s(ao2, 2); s(s1, 2.5); s(s2, 2.5); s(b1, 5); s(b2, 5); s(mirror, 2); px.set(2 / w, 2 / h);
  }
  function draw(tier, look) {
    if (!tier || !able) { refOn.value = 0; renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    const far = camera.position.distanceTo(look), rich = tier > 1; refOn.value = 0;
    if (tier > 2 && hide.length) { reflect(look); refOn.value = 1; }
    renderer.setRenderTarget(main); renderer.render(scene, camera);
    if (rich) {
      inv.copy(camera.projectionMatrixInverse); AO.uniforms.R.value = Math.max(.32, Math.min(1.5, far * .04)); AO.uniforms.scale.value = camera.projectionMatrix.elements[5] * .5; run(AO, ao1);
      SOFT.uniforms.t.value = ao1.texture; SOFT.uniforms.dir.value.set(px.x, 0); run(SOFT, ao2); SOFT.uniforms.t.value = ao2.texture; SOFT.uniforms.dir.value.set(0, px.y); run(SOFT, ao1);
      const two = (from, a, b, k, cut) => { const U = BLUR.uniforms; U.cut.value = cut; U.t.value = from; U.dir.value.set(k / a.width, 0); run(BLUR, a === s1 ? s2 : b2); U.cut.value = 0; U.t.value = b.texture; U.dir.value.set(0, k / a.height); run(BLUR, a); };
      two(main.texture, s1, s2, 1.5, 0); two(main.texture, b1, b2, 1.8, 1.25); two(b1.texture, b1, b2, 3.2, 0);
    }
    END.uniforms.focus.value = far; END.uniforms.dof.value = far < 26 ? Math.min(1, (26 - far) / 8) * .85 : 0; END.uniforms.use.value = rich ? 1 : 0; run(END, null);
  }
  return { able, draw, size, gloss, END };
};
