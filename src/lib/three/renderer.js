import { Platform } from 'react-native';
import * as THREE from 'three';

// expo-gl の gl（WebGL2 っぽいコンテキスト）から three.js のレンダラーを作る。
// three.js はブラウザの <canvas> を前提にしているので、足りない部分をここで補う。
export function createRenderer(gl) {
  const width = gl.drawingBufferWidth;
  const height = gl.drawingBufferHeight;

  if (Platform.OS !== 'web') {
    // expo-gl が対応していない設定は無視する（警告が大量に出るのを防ぐ）
    const pixelStorei = gl.pixelStorei.bind(gl);
    gl.pixelStorei = (param, value) => {
      if (param === gl.UNPACK_FLIP_Y_WEBGL) pixelStorei(param, value);
    };
    // ログが null で返ってくると three.js が落ちるので空文字にする
    const programLog = gl.getProgramInfoLog.bind(gl);
    gl.getProgramInfoLog = (p) => programLog(p) ?? '';
    const shaderLog = gl.getShaderInfoLog.bind(gl);
    gl.getShaderInfoLog = (s) => shaderLog(s) ?? '';
    const attrs = gl.getContextAttributes?.();
    if (!attrs) {
      gl.getContextAttributes = () => ({
        alpha: true,
        antialias: true,
        depth: true,
        stencil: false,
        premultipliedAlpha: true,
        preserveDrawingBuffer: false,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
        desynchronized: false,
      });
    }
  }

  // three.js が触る canvas の代わり
  const canvas = {
    width,
    height,
    clientWidth: width,
    clientHeight: height,
    style: {},
    addEventListener: () => {},
    removeEventListener: () => {},
    getContext: () => gl,
  };

  // expo-gl の gl は WebGL2 の機能を持っているが、名前の上では WebGLRenderingContext なので、
  // three.js が「WebGL 1 は非対応」と勘違いして止まってしまう。作るときだけその判定を外す
  let renderer;
  const saved = globalThis.WebGLRenderingContext;
  if (Platform.OS !== 'web') globalThis.WebGLRenderingContext = undefined;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true });
  } finally {
    if (Platform.OS !== 'web') globalThis.WebGLRenderingContext = saved;
  }
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  return { renderer, width, height };
}

// 1フレーム描いて画面に出す
export function present(renderer, scene, camera, gl) {
  renderer.render(scene, camera);
  gl.endFrameEXP?.();
}
