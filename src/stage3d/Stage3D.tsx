import {
  ContactShadows,
  Environment,
  Lightformer,
  Line,
  OrthographicCamera,
  useCursor,
  useTexture,
} from '@react-three/drei';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { crescentSegments } from '../stage/crescent';
import type { DeviceButtonPosition } from '../stage/NabiaDevice';
import {
  ATTACH_POS,
  BACK_PHONE,
  DEVICE_METRICS,
  FRONT_PHONE,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from '../stage/stageGeometry';
import { deskTextures, leatherTextures, searchIconTexture, token } from './textures';

/**
 * 시연 무대 3D 층 (three.js · react-three-fiber).
 * 탁자 위에 폰 두 대(앞면 · 뒷면)와 나비아 본체를 내려다보는 제품 사진 구도.
 * - 좌표: 1 단위 = 무대 1px. 장면 그룹 안에서 x = 오른쪽, y = 화면 위쪽, z = 높이(탁자 = 0)
 * - 정사영 카메라라 폰 앞면 화면 자리가 무대 좌표와 정확히 겹친다 → 앱(DOM)을 그 위에 그대로 얹는다.
 * - 동작 규칙은 모두 StageShell에 있고, 여기는 그리기와 끌기 좌표 변환만 한다.
 */

export interface Stage3DProps {
  scale: number;
  devicePos: { x: number; y: number };
  attached: boolean;
  isDragging: boolean;
  inSnapZone: boolean;
  isShaking: boolean;
  isPulsing: boolean;
  pressed: DeviceButtonPosition | null;
  nfcWave: { key: number; position: DeviceButtonPosition } | null;
  onDragStart: () => void;
  onDragMove: (x: number, y: number) => void;
  onDragEnd: (x: number, y: number) => void;
  onPress: (position: DeviceButtonPosition) => void;
}

const M = DEVICE_METRICS;
const CASE_TOP = 46; // 뒷면 케이스 윗면 높이
const LIFT = 130; // 들고 있을 때 높이
const PRESS_DEPTH = 3;

const toLocal = (sx: number, sy: number): [number, number] => [
  sx - STAGE_WIDTH / 2,
  STAGE_HEIGHT / 2 - sy,
];

/* ---------- 도형 ---------- */

function roundedRect(w: number, h: number, r: number): THREE.Shape {
  // 길이 0인 변을 만들지 않는다(겹친 점은 모서리 깎기에서 뾰족한 자국을 만든다)
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const rr = Math.min(r, w / 2, h / 2);
  const flatW = w - rr * 2 > 0.01;
  const flatH = h - rr * 2 > 0.01;
  s.moveTo(x + rr, y);
  if (flatW) s.lineTo(x + w - rr, y);
  s.absarc(x + w - rr, y + rr, rr, -Math.PI / 2, 0, false);
  if (flatH) s.lineTo(x + w, y + h - rr);
  s.absarc(x + w - rr, y + h - rr, rr, 0, Math.PI / 2, false);
  if (flatW) s.lineTo(x + rr, y + h);
  s.absarc(x + rr, y + h - rr, rr, Math.PI / 2, Math.PI, false);
  if (flatH) s.lineTo(x, y + rr);
  s.absarc(x + rr, y + rr, rr, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** 바깥 크기를 그대로 두고 모서리를 굴린 판. 높이 0 → depth + 2·bevel */
function slab(
  w: number,
  h: number,
  r: number,
  depth: number,
  bevel: number,
): THREE.ExtrudeGeometry {
  const g = new THREE.ExtrudeGeometry(
    roundedRect(w - bevel * 2, h - bevel * 2, Math.max(1, r - bevel)),
    {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 6,
      curveSegments: 32,
    },
  );
  g.translate(0, 0, bevel);
  return g;
}

/** 무늬 없는 플라스틱·금속 판: 면을 이어 붙여 둥근 모서리를 매끄럽게 비춘다 */
function smooth(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.deleteAttribute('uv');
  const m = mergeVertices(g, 0.01);
  m.computeVertexNormals();
  return m;
}

function crescentShape(w: number, h: number, left: number, top: number): THREE.Shape {
  const s = new THREE.Shape();
  const P = (p: [number, number]): [number, number] => [left + p[0], top - p[1]];
  for (const seg of crescentSegments(w, h)) {
    if (seg.kind === 'C') s.bezierCurveTo(...P(seg.c1), ...P(seg.c2), ...P(seg.p));
    else if (seg.kind === 'M') s.moveTo(...P(seg.p));
    else s.lineTo(...P(seg.p));
  }
  return s;
}

function useShake(ref: React.RefObject<THREE.Group>, baseX: number, active: boolean) {
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.x = active ? baseX + Math.sin(clock.elapsedTime * 95) * 3 : baseX;
  });
}

/* ---------- 탁자 ---------- */

function Desk() {
  const { map, normalMap } = useMemo(deskTextures, []);
  return (
    <mesh receiveShadow>
      <planeGeometry args={[3400, 2400]} />
      <meshStandardMaterial
        map={map}
        normalMap={normalMap}
        normalScale={new THREE.Vector2(0.4, 0.4)}
        roughness={0.93}
      />
    </mesh>
  );
}

/* ---------- 폰 앞면 (케이스 테두리 + 검은 유리) ---------- */

function FrontPhone({ shaking }: { shaking: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const [cx, cy] = toLocal(FRONT_PHONE.x + FRONT_PHONE.w / 2, FRONT_PHONE.y + FRONT_PHONE.h / 2);
  useShake(ref, cx, shaking);

  const geo = useMemo(
    () => ({
      shell: slab(FRONT_PHONE.w + 12, FRONT_PHONE.h + 12, FRONT_PHONE.radius + 6, 30, 6),
      body: slab(FRONT_PHONE.w, FRONT_PHONE.h, FRONT_PHONE.radius, 2, 1.5),
      glass: new THREE.ShapeGeometry(roundedRect(360, 780, 32), 24),
      power: slab(10, 76, 4, 12, 2),
    }),
    [],
  );
  const leather = useMemo(() => leatherTextures(BACK_PHONE.w, BACK_PHONE.h, BACK_PHONE.radius), []);
  const powerY = FRONT_PHONE.h / 2 - (230 + 38);

  return (
    <group ref={ref} position={[cx, cy, 0]}>
      <mesh geometry={geo.shell} castShadow receiveShadow>
        <meshPhysicalMaterial
          map={leather.map}
          normalMap={leather.normalMap}
          normalScale={new THREE.Vector2(0.5, 0.5)}
          roughness={0.78}
          sheen={0.4}
          sheenRoughness={0.8}
        />
      </mesh>
      <mesh geometry={geo.body} position={[0, 0, 40]} castShadow>
        <meshPhysicalMaterial
          color={token('--stage-phone-body')}
          roughness={0.25}
          clearcoat={0.6}
        />
      </mesh>
      <mesh geometry={geo.glass} position={[0, 0, 45.3]}>
        <meshPhysicalMaterial
          color={token('--stage-phone-glass')}
          roughness={0.06}
          clearcoat={1}
          clearcoatRoughness={0.04}
        />
      </mesh>
      <mesh geometry={geo.power} position={[FRONT_PHONE.w / 2 + 8, powerY, 14]} castShadow>
        <meshStandardMaterial color={token('--stage-metal')} metalness={0.9} roughness={0.35} />
      </mesh>
    </group>
  );
}

/* ---------- 폰 뒷면 (엠보싱 다이어리 케이스) ---------- */

function BackPhone({
  shaking,
  showTarget,
  inSnapZone,
}: {
  shaking: boolean;
  showTarget: boolean;
  inSnapZone: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const centerSx = BACK_PHONE.x + BACK_PHONE.w / 2;
  const centerSy = BACK_PHONE.y + BACK_PHONE.h / 2;
  const [cx, cy] = toLocal(centerSx, centerSy);
  useShake(ref, cx, shaking);

  const { camera, flash, clasp } = BACK_PHONE;
  const camX = -BACK_PHONE.w / 2 + camera.left + camera.w / 2;
  const camY = BACK_PHONE.h / 2 - (camera.top + camera.h / 2);
  const lensR = BACK_PHONE.lensDiameter / 2;

  const geo = useMemo(
    () => ({
      case: slab(BACK_PHONE.w, BACK_PHONE.h, BACK_PHONE.radius, 34, 6),
      clasp: slab(34, clasp.h, 9, 12, 3),
      window: smooth(slab(camera.w, camera.h, camera.w / 2, 4, 2)),
      ring: new THREE.CylinderGeometry(lensR + 3, lensR + 3, 6, 48),
      lens: new THREE.CylinderGeometry(lensR - 0.5, lensR - 0.5, 2, 48),
      inner: new THREE.CircleGeometry(lensR * 0.42, 40),
      flash: new THREE.CylinderGeometry(flash.d / 2, flash.d / 2, 2, 24),
    }),
    [camera.h, camera.w, clasp.h, flash.d, lensR],
  );
  const leather = useMemo(() => leatherTextures(BACK_PHONE.w, BACK_PHONE.h, BACK_PHONE.radius), []);

  // 붙일 자리 점선(끌고 있을 때만)
  const targetPts = useMemo(() => {
    const ax = ATTACH_POS.cx - centerSx;
    const ay = centerSy - ATTACH_POS.cy;
    const pts = roundedRect(M.width, M.height, M.radius).getSpacedPoints(96);
    return pts.map((p) => [ax + p.x, ay + p.y, CASE_TOP + 0.8] as [number, number, number]);
  }, [centerSx, centerSy]);

  return (
    <group ref={ref} position={[cx, cy, 0]}>
      <mesh geometry={geo.case} castShadow receiveShadow>
        <meshPhysicalMaterial
          map={leather.map}
          normalMap={leather.normalMap}
          normalScale={new THREE.Vector2(1.1, 1.1)}
          roughness={0.82}
          sheen={0.45}
          sheenRoughness={0.75}
        />
      </mesh>
      <mesh
        geometry={geo.clasp}
        position={[-BACK_PHONE.w / 2 - 9, BACK_PHONE.h / 2 - (clasp.top + clasp.h / 2), 12]}
        castShadow
      >
        <meshPhysicalMaterial color={token('--stage-case')} roughness={0.8} sheen={0.4} />
      </mesh>

      <group position={[camX, camY, CASE_TOP - 2]}>
        <mesh geometry={geo.window} castShadow receiveShadow>
          <meshStandardMaterial
            color={token('--stage-camera-island')}
            metalness={0.95}
            roughness={0.28}
          />
        </mesh>
        {BACK_PHONE.lensCentersY.map((ly) => {
          const y = camera.h / 2 - ly;
          return (
            <group key={ly} position={[0, y, 8]}>
              <mesh
                geometry={geo.ring}
                rotation={[Math.PI / 2, 0, 0]}
                position={[0, 0, 3]}
                castShadow
              >
                <meshStandardMaterial
                  color={token('--stage-lens-ring')}
                  metalness={0.85}
                  roughness={0.3}
                />
              </mesh>
              <mesh geometry={geo.lens} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 6.5]}>
                <meshPhysicalMaterial
                  color={token('--stage-lens-outer')}
                  roughness={0.04}
                  clearcoat={1}
                  clearcoatRoughness={0.02}
                />
              </mesh>
              <mesh geometry={geo.inner} position={[0, 0, 7.6]}>
                <meshPhysicalMaterial
                  color={token('--stage-lens-inner')}
                  roughness={0.15}
                  metalness={0.4}
                />
              </mesh>
            </group>
          );
        })}
      </group>

      <mesh
        geometry={geo.flash}
        rotation={[Math.PI / 2, 0, 0]}
        position={[-BACK_PHONE.w / 2 + flash.cx, BACK_PHONE.h / 2 - flash.cy, CASE_TOP + 1]}
      >
        <meshStandardMaterial color={token('--stage-flash')} roughness={0.35} />
      </mesh>

      {showTarget ? (
        <Line
          points={targetPts}
          color={token('--text')}
          lineWidth={2}
          dashed
          dashSize={9}
          gapSize={7}
          transparent
          opacity={inSnapZone ? 0.95 : 0.45}
        />
      ) : null}
    </group>
  );
}

/* ---------- 나비아 본체 ---------- */

interface Device3DProps {
  devicePos: { x: number; y: number };
  attached: boolean;
  isDragging: boolean;
  isPulsing: boolean;
  shaking: boolean;
  pressed: DeviceButtonPosition | null;
  nfcWave: { key: number; position: DeviceButtonPosition } | null;
  onDragStart: () => void;
  onDragMove: (x: number, y: number) => void;
  onDragEnd: (x: number, y: number) => void;
  onPress: (position: DeviceButtonPosition) => void;
}

const BODY_H = 22;
const TOP_BTN_Y = M.height / 2 - M.topBtnTop - M.topBtnDiameter / 2;
const CRESCENT_TOP = M.height / 2 - M.bottomBtnTop;
const SEARCH_Y = CRESCENT_TOP - M.bottomBtnHeight * 0.62;

function Device3D(p: Device3DProps) {
  const group = useRef<THREE.Group>(null);
  const topRef = useRef<THREE.Group>(null);
  const bottomRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const ringStart = useRef<number | null>(null);
  const dragOffset = useRef<[number, number]>([0, 0]);
  const [hoverBody, setHoverBody] = useState(false);
  const [hoverBtn, setHoverBtn] = useState(false);
  useCursor(hoverBody && !p.attached && !p.isDragging, 'grab');
  useCursor(hoverBtn && p.attached, 'pointer');

  const logo = useTexture(`${import.meta.env.BASE_URL}logos/nabia-symbol-white.svg`);
  useEffect(() => {
    logo.colorSpace = THREE.SRGBColorSpace;
    logo.anisotropy = 8;
    logo.needsUpdate = true;
  }, [logo]);
  const search = useMemo(searchIconTexture, []);

  const geo = useMemo(
    () => ({
      body: smooth(slab(M.width, M.height, M.radius, BODY_H - 8, 4)),
      well: new THREE.ShapeGeometry(
        roundedRect(M.width - M.rimInset * 2, M.height - M.rimInset * 2, M.radius - M.rimInset),
        32,
      ),
      top: smooth(slab(M.topBtnDiameter, M.topBtnDiameter, M.topBtnDiameter / 2, 6, 2.5)),
      crescent: (() => {
        const g = new THREE.ExtrudeGeometry(
          crescentShape(M.bottomBtnWidth, M.bottomBtnHeight, -M.bottomBtnWidth / 2, CRESCENT_TOP),
          {
            depth: 5,
            bevelEnabled: true,
            bevelThickness: 2,
            bevelSize: 1.5,
            bevelSegments: 4,
            curveSegments: 24,
          },
        );
        g.translate(0, 0, 2);
        return smooth(g);
      })(),
      ring: new THREE.RingGeometry(16, 19, 64),
    }),
    [],
  );

  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);

  const centerStage = (x: number, y: number): [number, number] => [
    x + M.width / 2,
    y + M.height / 2,
  ];

  const stageFromEvent = (e: ThreeEvent<PointerEvent>): [number, number] | null => {
    if (!e.ray.intersectPlane(plane, hit)) return null;
    return [hit.x + STAGE_WIDTH / 2, hit.z + STAGE_HEIGHT / 2];
  };

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (p.attached) return;
    e.stopPropagation();
    const s = stageFromEvent(e);
    if (!s) return;
    const [ccx, ccy] = centerStage(p.devicePos.x, p.devicePos.y);
    dragOffset.current = [ccx - s[0], ccy - s[1]];
    (e.target as unknown as Element).setPointerCapture(e.pointerId);
    p.onDragStart();
  };

  const toTopLeft = (s: [number, number]): [number, number] => [
    s[0] + dragOffset.current[0] - M.width / 2,
    s[1] + dragOffset.current[1] - M.height / 2,
  ];

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!p.isDragging) return;
    const s = stageFromEvent(e);
    if (s) p.onDragMove(...toTopLeft(s));
  };

  const onPointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!p.isDragging) return;
    (e.target as unknown as Element).releasePointerCapture(e.pointerId);
    const s = stageFromEvent(e);
    const [x, y] = s ? toTopLeft(s) : [p.devicePos.x, p.devicePos.y];
    p.onDragEnd(x, y);
  };

  useEffect(() => {
    if (p.nfcWave) ringStart.current = -1; // 다음 프레임에서 시작 시각 기록
  }, [p.nfcWave]);

  useFrame(({ clock }, dt) => {
    const g = group.current;
    if (!g) return;
    const [scx, scy] = centerStage(p.devicePos.x, p.devicePos.y);
    const [tx, ty] = toLocal(scx, scy);
    const tz = p.isDragging ? LIFT : p.attached ? CASE_TOP : 0;
    const kxy = p.isDragging ? 1 : 1 - Math.exp(-dt * 16);
    const kz = 1 - Math.exp(-dt * 12);
    g.position.x += (tx - g.position.x) * kxy;
    g.position.y += (ty - g.position.y) * kxy;
    g.position.z += (tz - g.position.z) * kz;
    if (p.shaking && p.attached) g.position.x += Math.sin(clock.elapsedTime * 95) * 3;
    const ts = p.isPulsing ? 1.03 : p.isDragging ? 1.02 : 1;
    const s = g.scale.x + (ts - g.scale.x) * (1 - Math.exp(-dt * 20));
    g.scale.setScalar(s);
    // 그림자 방향을 위해 들 때 아주 살짝 기울임
    const tilt = p.isDragging ? 0.05 : 0;
    g.rotation.y += (tilt - g.rotation.y) * kz;

    const kp = 1 - Math.exp(-dt * 45);
    if (topRef.current) {
      const target = p.pressed === 'top' ? BODY_H - 1 - PRESS_DEPTH : BODY_H - 1;
      topRef.current.position.z += (target - topRef.current.position.z) * kp;
    }
    if (bottomRef.current) {
      const target = p.pressed === 'bottom' ? BODY_H - 1 - PRESS_DEPTH : BODY_H - 1;
      bottomRef.current.position.z += (target - bottomRef.current.position.z) * kp;
    }

    const ring = ringRef.current;
    if (ring) {
      if (ringStart.current === -1) ringStart.current = clock.elapsedTime;
      const t0 = ringStart.current;
      const u = t0 === null ? 1 : (clock.elapsedTime - t0) / 0.45;
      if (u >= 1) {
        ring.visible = false;
      } else {
        ring.visible = true;
        ring.position.y = p.nfcWave?.position === 'bottom' ? SEARCH_Y : TOP_BTN_Y;
        ring.scale.setScalar(1 + u * 6);
        (ring.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - u);
      }
    }
  });

  const [ix, iy] = toLocal(...centerStage(p.devicePos.x, p.devicePos.y));
  const topH = 11; // 원형 버튼 높이

  return (
    <group
      ref={group}
      position={[ix, iy, p.attached ? CASE_TOP : 0]}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerOver={() => setHoverBody(true)}
      onPointerOut={() => setHoverBody(false)}
    >
      <mesh geometry={geo.body} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={token('--stage-module-rim')}
          roughness={0.5}
          clearcoat={0.25}
          clearcoatRoughness={0.4}
        />
      </mesh>
      <mesh geometry={geo.well} position={[0, 0, BODY_H + 0.05]} receiveShadow>
        <meshStandardMaterial color={token('--stage-module-well')} roughness={0.65} />
      </mesh>

      <group ref={topRef} position={[0, TOP_BTN_Y, BODY_H - 1]}>
        <mesh
          geometry={geo.top}
          castShadow
          onClick={(e) => {
            if (!p.attached) return;
            e.stopPropagation();
            p.onPress('top');
          }}
          onPointerOver={() => setHoverBtn(true)}
          onPointerOut={() => setHoverBtn(false)}
        >
          <meshPhysicalMaterial
            color={token('--text')}
            roughness={0.32}
            clearcoat={0.5}
            clearcoatRoughness={0.2}
          />
        </mesh>
        <mesh position={[0, 0, topH + 0.3]}>
          <planeGeometry args={[M.topBtnDiameter * 0.46, M.topBtnDiameter * 0.46 * (618 / 550)]} />
          <meshStandardMaterial map={logo} transparent roughness={0.4} depthWrite={false} />
        </mesh>
      </group>

      <group ref={bottomRef} position={[0, 0, BODY_H - 1]}>
        <mesh
          geometry={geo.crescent}
          castShadow
          onClick={(e) => {
            if (!p.attached) return;
            e.stopPropagation();
            p.onPress('bottom');
          }}
          onPointerOver={() => setHoverBtn(true)}
          onPointerOut={() => setHoverBtn(false)}
        >
          <meshPhysicalMaterial
            color={token('--stage-module-crescent')}
            roughness={0.45}
            clearcoat={0.2}
          />
        </mesh>
        <mesh position={[0, SEARCH_Y, 9.3]}>
          <planeGeometry args={[M.bottomBtnHeight * 0.44, M.bottomBtnHeight * 0.44]} />
          <meshStandardMaterial map={search} transparent roughness={0.5} depthWrite={false} />
        </mesh>
      </group>

      <mesh
        ref={ringRef}
        geometry={geo.ring}
        position={[0, TOP_BTN_Y, BODY_H + 16]}
        visible={false}
      >
        <meshBasicMaterial color={token('--mint-strong')} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ---------- 장면 ---------- */

function CameraZoom({ scale }: { scale: number }) {
  return (
    <OrthographicCamera
      makeDefault
      position={[0, 3000, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      zoom={scale}
      near={10}
      far={6000}
    />
  );
}

export default function Stage3D(props: Stage3DProps) {
  return (
    <Canvas
      className="stage-3d"
      shadows="variance"
      dpr={[1, 2]}
      gl={{ antialias: true, preserveDrawingBuffer: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.toneMappingExposure = 1;
      }}
    >
      <CameraZoom scale={props.scale} />
      {/* 제품 사진 조명: 바로 위는 어둡게(검은 유리가 검게 보이도록), 빛은 왼쪽 위에서 비스듬히 */}
      <hemisphereLight args={[token('--card'), token('--stage-desk'), 1.05]} />
      <directionalLight
        castShadow
        position={[-850, 1700, -750]}
        intensity={1.9}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
        shadow-radius={14}
        shadow-blurSamples={20}
      >
        <orthographicCamera attach="shadow-camera" args={[-1400, 1400, 1400, -1400, 100, 6000]} />
      </directionalLight>

      <Environment resolution={256} frames={1} environmentIntensity={0.55}>
        <Lightformer form="rect" intensity={3} position={[-6, 4, -4]} scale={[8, 4, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[6, 3, 3]} scale={[6, 2, 1]} />
        <Lightformer form="rect" intensity={0.8} position={[0, 2, 7]} scale={[10, 1.5, 1]} />
        <Lightformer form="ring" intensity={0.25} position={[0, 9, 0]} scale={[3, 3, 1]} />
      </Environment>

      <ContactShadows
        position={[0, 0.5, 0]}
        scale={[2600, 1600]}
        resolution={1024}
        far={240}
        blur={2.2}
        opacity={0.6}
        color={token('--stage-contact-shadow')}
      />

      <group rotation={[-Math.PI / 2, 0, 0]}>
        <Desk />
        <FrontPhone shaking={props.isShaking} />
        <BackPhone
          shaking={props.isShaking}
          showTarget={props.isDragging}
          inSnapZone={props.inSnapZone}
        />
        <Suspense fallback={null}>
          <Device3D
            devicePos={props.devicePos}
            attached={props.attached}
            isDragging={props.isDragging}
            isPulsing={props.isPulsing}
            shaking={props.isShaking}
            pressed={props.pressed}
            nfcWave={props.nfcWave}
            onDragStart={props.onDragStart}
            onDragMove={props.onDragMove}
            onDragEnd={props.onDragEnd}
            onPress={props.onPress}
          />
        </Suspense>
      </group>
    </Canvas>
  );
}
