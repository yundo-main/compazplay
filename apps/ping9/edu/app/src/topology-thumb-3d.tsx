// 레슨 카드의 3D 토폴로지 썸네일 — startDocument의 장비·링크를 three.js로 그린다 (E6.9).
// 장비 모델은 packages/editor의 공장(device-models-3d)을 쓴다 — 팔레트 3D 아이콘과 같은 그림.
// 천천히 도는 턴테이블 느낌. React.lazy로 불러 본체 three 청크와 나눠 쓴다.
// 카드마다 WebGLRenderer를 만들면 한 화면에 70+ 컨텍스트가 돼 브라우저 한도를 넘고 새로고침이
// 느려진다 — 렌더러·RAF는 하나만 두고 각 카드의 2D 캔버스로 복사한다 (E6.113)

import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { Lesson } from "@ping9/edu-core";
import { deviceModel, linkTube, mesh, ICE } from "@ping9/editor/device-models-3d";

const W = 240;
const H = 110;

interface ThumbScene {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly world: THREE.Group;
  readonly canvas: HTMLCanvasElement;
}

const thumbs = new Set<ThumbScene>();
let shared: THREE.WebGLRenderer | null = null;
let raf = 0;
const started = performance.now();

const renderAll = () => {
  if (shared === null || thumbs.size === 0) { raf = 0; return; }
  const t = (performance.now() - started) / 1000;
  const ctxOf = (canvas: HTMLCanvasElement) => canvas.getContext("2d");
  for (const thumb of thumbs) {
    thumb.world.rotation.y = Math.sin(t * 0.4) * 0.4;
    shared.render(thumb.scene, thumb.camera);
    // 같은 태스크 안에서는 그리기 버퍼가 유효하니 WebGL 캔버스를 2D로 복사할 수 있다
    ctxOf(thumb.canvas)?.drawImage(shared.domElement, 0, 0, thumb.canvas.width, thumb.canvas.height);
  }
  raf = requestAnimationFrame(renderAll);
};

const ensureShared = () => {
  if (shared === null) {
    shared = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    shared.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    shared.setSize(W, H);
  }
  return shared;
};

export function TopologyThumb3D({ document }: { readonly document: Lesson["startDocument"] }) {
  const host = useRef<HTMLDivElement>(null);
  const quiz = document === undefined;

  useEffect(() => {
    const el = host.current;
    if (el === null || document === undefined) return;

    const canvas = window.document.createElement("canvas");
    const dpr = Math.min(window.devicePixelRatio, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    el.appendChild(canvas);

    // 문서 좌표를 세계 좌표로 — x→x, y→z(평면에 눕힘), 중심 맞춤
    const xs = document.devices.map((device) => device.position.x);
    const ys = document.devices.map((device) => device.position.y);
    const [minX, maxX] = [Math.min(...xs), Math.max(...xs)];
    const [minY, maxY] = [Math.min(...ys), Math.max(...ys)];
    const span = Math.max(maxX - minX, maxY - minY, 1);
    const scale = 4.4 / span;
    const at = new Map<string, THREE.Vector3>();

    const world = new THREE.Group();
    for (const device of document.devices) {
      const x = (device.position.x - minX) * scale - (maxX - minX) * scale / 2;
      const z = (device.position.y - minY) * scale - (maxY - minY) * scale / 2;
      const model = deviceModel(device.kind);
      model.position.set(x, 0, z);
      model.scale.setScalar(0.62);
      world.add(model);
      at.set(device.id, new THREE.Vector3(x, 0.1, z));
    }
    for (const link of document.links) {
      const a = at.get(link.ends[0].deviceId);
      const b = at.get(link.ends[1].deviceId);
      if (a !== undefined && b !== undefined) world.add(linkTube(a, b));
    }

    const board = mesh(new THREE.CylinderGeometry(3.1, 3.4, 0.14, 8), ICE, 0.35);
    board.position.y = -0.1;
    world.add(board);

    const scene = new THREE.Scene();
    scene.add(world);
    const camera = new THREE.PerspectiveCamera(32, W / H, 0.1, 100);
    const center = new THREE.Vector3(0, 0.3, 0);
    const radius = Math.max(4.2, (maxX - minX) * scale * 0.72 + 2);
    camera.position.set(0, radius * 0.9, radius * 0.95);
    camera.lookAt(center);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(3, 6, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x8fdcff, 0.5);
    rim.position.set(-4, 3, -3);
    scene.add(rim);

    ensureShared();
    const thumb: ThumbScene = { scene, camera, world, canvas };
    thumbs.add(thumb);
    if (raf === 0) raf = requestAnimationFrame(renderAll);

    return () => {
      thumbs.delete(thumb);
      scene.traverse((node) => {
        if (node instanceof THREE.Mesh) node.geometry.dispose();
      });
      canvas.remove();
    };
  }, [document]);

  if (quiz) return <div className="edu-thumb edu-thumb-quiz"><b>?</b><span>퀴즈</span></div>;
  return <div ref={host} className="edu-thumb3d" />;
}
