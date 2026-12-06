import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer } from 'three';

export function createWorkLight() {
  const canvas = document.createElement('canvas');
  const options = { alpha:true, antialias:false, powerPreference:'low-power' };
  const context = canvas.getContext('webgl2',options);
  if (!context) return null;

  const renderer = new WebGLRenderer({ canvas, context, ...options });
  renderer.setClearColor(0,0);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
  canvas.className = 'work-light';
  canvas.setAttribute('aria-hidden','true');

  const camera = new OrthographicCamera(-1,1,1,-1,.1,4);
  camera.position.z = 1;
  const scene = new Scene();
  const geometry = new PlaneGeometry(2,2);
  const material = new ShaderMaterial({
    transparent:true,
    depthTest:false,
    depthWrite:false,
    uniforms:{ pointer:{ value:new Vector2(.5,.5) }, aspect:{ value:1 } },
    vertexShader:`
      varying vec2 imageUV;
      void main() {
        imageUV = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader:`
      varying vec2 imageUV;
      uniform vec2 pointer;
      uniform float aspect;
      void main() {
        vec2 displacement = imageUV - pointer;
        displacement.x *= clamp(aspect, 0.65, 2.2);
        float glow = exp(-5.0 * dot(displacement, displacement));
        gl_FragColor = vec4(1.0, 0.94, 0.84, glow * 0.09);
      }`,
  });
  scene.add(new Mesh(geometry,material));

  let surface;
  let request = 0;
  let mouseX, mouseY;
  let size = [0,0];

  const hide = () => {
    cancelAnimationFrame(request);
    request = 0;
    if (surface) canvas.remove();
    surface = null;
  };
  const draw = () => {
    request = 0;
    if (!surface?.isConnected) { hide(); return; }
    const bounds = surface.getBoundingClientRect();
    if (bounds.width < 1 || bounds.height < 1) return;
    const width = Math.round(bounds.width);
    const height = Math.round(bounds.height);
    if (width !== size[0] || height !== size[1]) {
      renderer.setSize(width,height,false);
      material.uniforms.aspect.value = width / height;
      size = [width,height];
    }
    material.uniforms.pointer.value.set(
      Math.max(0,Math.min(1,(mouseX-bounds.left)/bounds.width)),
      1-Math.max(0,Math.min(1,(mouseY-bounds.top)/bounds.height)),
    );
    renderer.render(scene,camera);
  };
  const observer = new ResizeObserver(() => {
    if (surface && !request) request = requestAnimationFrame(draw);
  });

  return {
    track(node,x,y) {
      if (surface !== node) {
        observer.disconnect();
        surface = node;
        if (!surface) { hide();return; }
        surface.append(canvas);
        observer.observe(surface);
      }
      mouseX = x;
      mouseY = y;
      if (!request && surface) request = requestAnimationFrame(draw);
    },
    hide() { observer.disconnect();hide(); },
    dispose() {
      observer.disconnect();
      hide();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
