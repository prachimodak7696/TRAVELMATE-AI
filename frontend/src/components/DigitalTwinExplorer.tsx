import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { 
  Compass, Eye, Play, Pause, CloudRain, Sun, Cloud, Sunset, 
  MapPin, Mountain, Waves, Landmark, Info, ChevronRight, RotateCcw,
  Clock, Moon, Wind, Leaf, ShieldAlert, Sparkles
} from 'lucide-react';
import { DigitalTwinData, DigitalTwinWaypoint, EnvironmentalMonitorData } from '../types';

interface DigitalTwinExplorerProps {
  data: DigitalTwinData;
  activeDay?: number;
  environmentalData?: EnvironmentalMonitorData;
}

export const DigitalTwinExplorer: React.FC<DigitalTwinExplorerProps> = ({ data, activeDay = 0, environmentalData }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedWaypoint, setSelectedWaypoint] = useState<DigitalTwinWaypoint | null>(
    data.waypoints[0] || null
  );
  const [isPlayingRoute, setIsPlayingRoute] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [selectedDayFilter, setSelectedDayFilter] = useState(activeDay);
  const [weatherPreset, setWeatherPreset] = useState<'sunny' | 'misty' | 'rainy' | 'sunset'>(
    (data.weather_preset as any) || 'sunny'
  );
  const [timeOfDay, setTimeOfDay] = useState<'dawn' | 'morning' | 'afternoon' | 'sunset' | 'night'>('morning');
  const [cameraView, setCameraView] = useState<'orbit' | 'overview' | 'arthur' | 'pratapgad' | 'lake'>('overview');

  // Animation & Three.js state references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const travelerMarkerRef = useRef<THREE.Mesh | null>(null);
  const routeSplineRef = useRef<THREE.CatmullRomCurve3 | null>(null);
  const animProgressRef = useRef(0);
  const rainSystemRef = useRef<THREE.Points | null>(null);
  const fogRef = useRef<THREE.FogExp2 | null>(null);
  const dirLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const isMouseDownRef = useRef(false);
  const mousePosRef = useRef({ x: 0, y: 0 });
  const cameraTargetRef = useRef(new THREE.Vector3(0, 0, 0));
  const cameraRadiusRef = useRef(75);
  const cameraThetaRef = useRef(0.8);
  const cameraPhiRef = useRef(0.6);
  const waypointMeshesRef = useRef<{ dayNumber: number; obj: THREE.Object3D }[]>([]);
  const routeMeshesRef = useRef<{ dayNumber: number; obj: THREE.Object3D }[]>([]);

  useEffect(() => {
    setSelectedDayFilter(activeDay);
  }, [activeDay]);

  useEffect(() => {
    setSelectedWaypoint(data.waypoints[0] || null);
    setWeatherPreset((data.weather_preset as any) || 'sunny');
  }, [data]);

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;

    // 1. Scene & Camera Setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a); // Slate-900 sky
    const fog = new THREE.FogExp2(0x1e293b, 0.008);
    scene.fog = fog;
    fogRef.current = fog;
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 500);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;
    container.replaceChildren(renderer.domElement);

    // 2. Lighting Setup
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 0.9);
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    const dirLight = new THREE.DirectionalLight(0xfff7ed, 1.4);
    dirLight.position.set(40, 70, 30);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);
    dirLightRef.current = dirLight;

    // 3. Terrain Generation (Western Ghats Sahyadri Hills)
    const terrainGeo = new THREE.PlaneGeometry(160, 160, 64, 64);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      // Multi-frequency hill equation for natural Sahyadri ridgelines
      const h1 = Math.sin(vx * 0.04) * Math.cos(vz * 0.04) * 8.0;
      const h2 = Math.sin(vx * 0.09 + 1.2) * Math.cos(vz * 0.08 - 0.5) * 4.0;
      const valley = Math.exp(-((vx * vx + vz * vz) / 3200)) * -3.0; // central valley basin
      const heightVal = Math.max(-2, h1 + h2 + valley);
      pos.setY(i, heightVal);
    }
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a2f, // Deep Sahyadri green
      roughness: 0.85,
      metalness: 0.1,
      flatShading: true,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // Grid wireframe underlay for futuristic digital twin aesthetic
    const gridHelper = new THREE.GridHelper(160, 32, 0x38bdf8, 0x1e293b);
    gridHelper.position.y = -2.1;
    scene.add(gridHelper);

    // 4. Venna Lake Water Plane
    const lakeGeo = new THREE.CylinderGeometry(9, 9, 0.4, 32);
    const lakeMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7, // Vibrant cyan-blue
      roughness: 0.2,
      metalness: 0.6,
      transparent: true,
      opacity: 0.85
    });
    const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
    lakeMesh.position.set(6.2, 0.2, -1.5);
    scene.add(lakeMesh);

    // 5. Build 3D Landmarks & Waypoint Markers
    const landmarkGroup = new THREE.Group();
    const wpEntries: { dayNumber: number; obj: THREE.Object3D }[] = [];
    data.waypoints.forEach((wp) => {
      const wpGroup = new THREE.Group();
      wpGroup.position.set(wp.x, wp.y, wp.z);

      // Distinguish landmark geometries
      let markerGeo: THREE.BufferGeometry;
      let markerColor: number;

      if (wp.landmark_type === 'fortress') {
        markerGeo = new THREE.CylinderGeometry(1.6, 2.0, 3.5, 8);
        markerColor = 0xf59e0b; // Amber fortress
      } else if (wp.landmark_type === 'waterfall') {
        markerGeo = new THREE.ConeGeometry(1.4, 4.0, 8);
        markerColor = 0x06b6d4; // Cyan cascade
      } else if (wp.landmark_type === 'lake') {
        markerGeo = new THREE.TorusGeometry(1.5, 0.4, 8, 16);
        markerColor = 0x38bdf8; // Sky blue ring
      } else if (wp.landmark_type === 'orchard') {
        markerGeo = new THREE.DodecahedronGeometry(1.4);
        markerColor = 0xef4444; // Strawberry red
      } else if (wp.landmark_type === 'resort') {
        markerGeo = new THREE.BoxGeometry(2.0, 2.0, 2.0);
        markerColor = 0x10b981; // Emerald resort
      } else {
        // Viewpoints (Arthur's Seat, Wilson, Kate's)
        markerGeo = new THREE.OctahedronGeometry(1.4);
        markerColor = 0x8b5cf6; // Purple peak
      }

      const markerMat = new THREE.MeshStandardMaterial({
        color: markerColor,
        roughness: 0.3,
        metalness: 0.4,
        emissive: markerColor,
        emissiveIntensity: 0.3
      });
      const markerMesh = new THREE.Mesh(markerGeo, markerMat);
      markerMesh.castShadow = true;
      wpGroup.add(markerMesh);

      // Pulsing Base Ring
      const ringGeo = new THREE.RingGeometry(1.8, 2.3, 24);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: markerColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.6
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.y = -wp.y + 0.1;
      wpGroup.add(ringMesh);

      // Vertical Locator Pin Beam
      const beamGeo = new THREE.CylinderGeometry(0.08, 0.08, 8, 8);
      const beamMat = new THREE.MeshBasicMaterial({
        color: markerColor,
        transparent: true,
        opacity: 0.4
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.y = 4;
      wpGroup.add(beam);

      wpGroup.name = wp.id;
      landmarkGroup.add(wpGroup);
      wpEntries.push({ dayNumber: wp.day_number, obj: wpGroup });
    });
    waypointMeshesRef.current = wpEntries;
    scene.add(landmarkGroup);

    // 6. Multi-day 3D Route Splines
    const routeColors = [0x38bdf8, 0xf59e0b, 0x10b981, 0xa855f7, 0xf43f5e];
    const allRoutePoints: THREE.Vector3[] = [];
    const routeEntries: { dayNumber: number; obj: THREE.Object3D }[] = [];

    data.daily_routes.forEach((r, idx) => {
      const pts = r.points_3d.map((p) => new THREE.Vector3(p[0], p[1] + 0.5, p[2]));
      allRoutePoints.push(...pts);

      if (pts.length > 1) {
        const curve = new THREE.CatmullRomCurve3(pts);
        const tubeGeo = new THREE.TubeGeometry(curve, pts.length * 6, 0.22, 8, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: routeColors[idx % routeColors.length],
          emissive: routeColors[idx % routeColors.length],
          emissiveIntensity: 0.6,
          roughness: 0.2
        });
        const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
        routeEntries.push({ dayNumber: r.day_number, obj: tubeMesh });
        scene.add(tubeMesh);
      }
    });
    routeMeshesRef.current = routeEntries;

    // Master spline for animated traveling beacon
    if (allRoutePoints.length > 2) {
      const masterSpline = new THREE.CatmullRomCurve3(allRoutePoints);
      routeSplineRef.current = masterSpline;

      const travelerGeo = new THREE.SphereGeometry(1.0, 16, 16);
      const travelerMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.0,
        roughness: 0.1
      });
      const travelerMesh = new THREE.Mesh(travelerGeo, travelerMat);
      travelerMarkerRef.current = travelerMesh;
      scene.add(travelerMesh);
    }

    // 7. Rain Particle System (for weather toggles)
    const rainCount = 1800;
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 140;
      rainPos[i * 3 + 1] = Math.random() * 60;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0x93c5fd,
      size: 0.35,
      transparent: true,
      opacity: 0.7
    });
    const rainSystem = new THREE.Points(rainGeo, rainMat);
    rainSystem.visible = weatherPreset === 'rainy';
    scene.add(rainSystem);
    rainSystemRef.current = rainSystem;

    // 8. Mouse Controls (Orbit / Pan)
    const onMouseDown = (e: MouseEvent) => {
      isMouseDownRef.current = true;
      mousePosRef.current = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isMouseDownRef.current) return;
      const dx = e.clientX - mousePosRef.current.x;
      const dy = e.clientY - mousePosRef.current.y;
      mousePosRef.current = { x: e.clientX, y: e.clientY };

      cameraThetaRef.current -= dx * 0.008;
      cameraPhiRef.current = Math.max(0.1, Math.min(Math.PI / 2 - 0.05, cameraPhiRef.current + dy * 0.008));
    };

    const onMouseUp = () => {
      isMouseDownRef.current = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cameraRadiusRef.current = Math.max(15, Math.min(140, cameraRadiusRef.current + e.deltaY * 0.06));
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    container.addEventListener('wheel', onWheel, { passive: false });

    // 9. Render & Animation Loop
    let animFrameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      // Animate Route Traveler Marker
      if (isPlayingRoute && routeSplineRef.current && travelerMarkerRef.current) {
        animProgressRef.current = (animProgressRef.current + delta * 0.03 * simSpeed) % 1.0;
        const targetPos = routeSplineRef.current.getPointAt(animProgressRef.current);
        travelerMarkerRef.current.position.copy(targetPos);
      }

      // Animate Rain Particles
      if (rainSystemRef.current && rainSystemRef.current.visible) {
        const positions = rainSystemRef.current.geometry.attributes.position.array as Float32Array;
        for (let i = 1; i < positions.length; i += 3) {
          positions[i] -= 0.8 * simSpeed;
          if (positions[i] < -2) {
            positions[i] = 50;
          }
        }
        rainSystemRef.current.geometry.attributes.position.needsUpdate = true;
      }

      // Update Camera based on Spherical coordinates
      const r = cameraRadiusRef.current;
      const theta = cameraThetaRef.current;
      const phi = cameraPhiRef.current;
      const target = cameraTargetRef.current;

      camera.position.x = target.x + r * Math.sin(phi) * Math.sin(theta);
      camera.position.y = target.y + r * Math.cos(phi);
      camera.position.z = target.z + r * Math.sin(phi) * Math.cos(theta);
      camera.lookAt(target);

      renderer.render(scene, camera);
    };

    animate();

    // 10. Resize Observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container || !renderer || !camera) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animFrameId);
      resizeObserver.disconnect();
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('wheel', onWheel);
      renderer.dispose();
    };
  }, [data]);

  // Atmosphere & Virtual Time Travel Lighting Updater
  useEffect(() => {
    if (!sceneRef.current || !dirLightRef.current || !hemiLightRef.current || !fogRef.current) return;
    const scene = sceneRef.current;
    const dir = dirLightRef.current;
    const hemi = hemiLightRef.current;
    const fog = fogRef.current;

    // Time of day overrides background and directional sun angle
    if (timeOfDay === 'dawn') {
      scene.background = new THREE.Color(0x2e1065); // Violet twilight
      fog.color = new THREE.Color(0x4c1d95);
      fog.density = 0.014;
      dir.color = new THREE.Color(0xfda4af); // Soft pink sunrise
      dir.position.set(-60, 25, 20);
      dir.intensity = 1.1;
      hemi.color = new THREE.Color(0xe0e7ff);
      hemi.intensity = 0.6;
    } else if (timeOfDay === 'morning') {
      scene.background = new THREE.Color(0x0f172a); // Crisp morning slate
      fog.color = new THREE.Color(0x1e293b);
      fog.density = 0.007;
      dir.color = new THREE.Color(0xffedd5); // Bright morning sun
      dir.position.set(40, 70, 30);
      dir.intensity = 1.5;
      hemi.color = new THREE.Color(0xffffff);
      hemi.intensity = 0.9;
    } else if (timeOfDay === 'afternoon') {
      scene.background = new THREE.Color(0x075985); // High midday azure
      fog.color = new THREE.Color(0x0369a1);
      fog.density = 0.005;
      dir.color = new THREE.Color(0xffffff); // Full spectrum noon
      dir.position.set(10, 85, 10);
      dir.intensity = 1.9;
      hemi.color = new THREE.Color(0xbae6fd);
      hemi.intensity = 1.1;
    } else if (timeOfDay === 'sunset') {
      scene.background = new THREE.Color(0x431407); // Sunset amber/crimson
      fog.color = new THREE.Color(0x7c2d12);
      fog.density = 0.010;
      dir.color = new THREE.Color(0xf97316); // Golden sunset
      dir.position.set(60, 18, -40);
      dir.intensity = 2.0;
      hemi.color = new THREE.Color(0xfef08a);
      hemi.intensity = 0.7;
    } else if (timeOfDay === 'night') {
      scene.background = new THREE.Color(0x020617); // Midnight dark sky
      fog.color = new THREE.Color(0x0f172a);
      fog.density = 0.012;
      dir.color = new THREE.Color(0x93c5fd); // Pale moonlight
      dir.position.set(20, 70, 20);
      dir.intensity = 0.35;
      hemi.color = new THREE.Color(0x1e293b);
      hemi.intensity = 0.3;
    }

    // Weather modifiers
    if (weatherPreset === 'misty') {
      fog.density = Math.max(fog.density, 0.024); // Dense Sahyadri valley mist
      dir.intensity *= 0.6;
      if (rainSystemRef.current) rainSystemRef.current.visible = false;
    } else if (weatherPreset === 'rainy') {
      fog.density = Math.max(fog.density, 0.016);
      dir.intensity *= 0.5;
      if (rainSystemRef.current) rainSystemRef.current.visible = true;
    } else {
      if (rainSystemRef.current) rainSystemRef.current.visible = false;
    }
  }, [weatherPreset, timeOfDay]);

  // Synchronize 3D waypoints, route tubes, and active spline with Day filter
  useEffect(() => {
    waypointMeshesRef.current.forEach(({ dayNumber, obj }) => {
      obj.visible = selectedDayFilter === 0 || dayNumber === selectedDayFilter;
    });
    routeMeshesRef.current.forEach(({ dayNumber, obj }) => {
      obj.visible = selectedDayFilter === 0 || dayNumber === selectedDayFilter;
    });

    const activeRoutes = selectedDayFilter === 0
      ? data.daily_routes
      : data.daily_routes.filter((r) => r.day_number === selectedDayFilter);
    const activePts: THREE.Vector3[] = [];
    activeRoutes.forEach((r) => {
      r.points_3d.forEach((p) => activePts.push(new THREE.Vector3(p[0], p[1] + 0.5, p[2])));
    });
    if (activePts.length > 2) {
      routeSplineRef.current = new THREE.CatmullRomCurve3(activePts);
      animProgressRef.current = 0;
    }
  }, [selectedDayFilter, data]);

  // Dynamic Camera presets derived from loaded destination waypoints
  const handleCameraPreset = (preset: string, targetWp?: DigitalTwinWaypoint) => {
    setCameraView(preset as any);
    if (preset === 'overview' || !targetWp) {
      cameraTargetRef.current.set(0, 0, 0);
      cameraRadiusRef.current = 80;
      cameraThetaRef.current = 0.8;
      cameraPhiRef.current = 0.65;
    } else {
      cameraTargetRef.current.set(targetWp.x, targetWp.y, targetWp.z);
      cameraRadiusRef.current = 26;
      cameraThetaRef.current = 1.6;
      cameraPhiRef.current = 0.5;
      setSelectedWaypoint(targetWp);
    }
  };

  const uniqueDayNumbers = Array.from(
    new Set([
      ...data.waypoints.map((w) => w.day_number),
      ...data.daily_routes.map((r) => r.day_number),
    ])
  )
    .filter((d) => d > 0)
    .sort((a, b) => a - b);

  const dayFilterOptions = [0, ...(uniqueDayNumbers.length > 0 ? uniqueDayNumbers : [1, 2, 3])];
  const presetWaypoints = data.waypoints.slice(0, 3);

  const filteredWaypoints = selectedDayFilter === 0
    ? data.waypoints
    : data.waypoints.filter((w) => w.day_number === selectedDayFilter);

  return (
    <div className="relative w-full h-[640px] bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl flex flex-col md:flex-row">
      {/* 3D WebGL Canvas Viewport */}
      <div className="relative flex-1 h-full min-h-[380px]">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Top Control Overlay HUD */}
        <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 pointer-events-none z-10">
          {/* Destination Badge & Environmental HUD */}
          <div className="pointer-events-auto space-y-2">
            <div className="bg-slate-900/90 backdrop-blur-md px-4 py-2 rounded-xl border border-slate-700/80 shadow-lg flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
              <div>
                <h3 className="text-white font-bold text-sm tracking-wide flex items-center gap-1.5">
                  <Mountain className="w-4 h-4 text-emerald-400" />
                  {data.destination_name}
                </h3>
                <p className="text-xs text-slate-400">
                  Alt: {data.base_elevation_m}m – {data.peak_elevation_m}m MSL • 3D Terrain Active
                </p>
              </div>
            </div>

            {/* Live Environmental HUD */}
            <div className="bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/80 shadow-md flex items-center gap-3 text-[11px] text-slate-300">
              <div className="flex items-center gap-1 text-emerald-400 font-semibold">
                <Wind className="w-3.5 h-3.5" />
                <span>AQI {environmentalData?.aqi_value ?? 28} (Pristine)</span>
              </div>
              <div className="h-3 w-px bg-slate-700" />
              <div className="flex items-center gap-1 text-amber-300">
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>{environmentalData?.temperature_c ?? 21.5}°C • UV {environmentalData?.uv_index ?? 5}</span>
              </div>
              <div className="h-3 w-px bg-slate-700" />
              <div className="flex items-center gap-1 text-cyan-300">
                <Leaf className="w-3.5 h-3.5 text-emerald-400" />
                <span>Saved {environmentalData?.carbon_saved_kg ?? 55.6}kg CO₂</span>
              </div>
            </div>
          </div>

          {/* Virtual Time Travel & Weather Atmosphere Controls */}
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            {/* Virtual Time Travel Controls */}
            <div className="bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-indigo-500/40 flex items-center gap-1 shadow-lg">
              <span className="text-[10px] uppercase font-bold text-indigo-300 px-2 flex items-center gap-1">
                <Clock className="w-3 h-3 text-indigo-400" />
                Time Travel:
              </span>
              <button
                onClick={() => setTimeOfDay('dawn')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition ${
                  timeOfDay === 'dawn' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
                title="Dawn (05:30 AM) - Valley Mist"
              >
                🌅 Dawn
              </button>
              <button
                onClick={() => setTimeOfDay('morning')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition ${
                  timeOfDay === 'morning' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                }`}
                title="Morning (08:30 AM) - Crisp Light"
              >
                ☀️ Morning
              </button>
              <button
                onClick={() => setTimeOfDay('afternoon')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition ${
                  timeOfDay === 'afternoon' ? 'bg-sky-500 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
                title="Afternoon (01:30 PM) - High Sun"
              >
                🌤️ Noon
              </button>
              <button
                onClick={() => setTimeOfDay('sunset')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition ${
                  timeOfDay === 'sunset' ? 'bg-orange-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
                title="Sunset (05:45 PM) - Golden Horizon"
              >
                🌇 Sunset
              </button>
              <button
                onClick={() => setTimeOfDay('night')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition ${
                  timeOfDay === 'night' ? 'bg-indigo-950 text-indigo-200 border border-indigo-500/40 shadow' : 'text-slate-400 hover:text-white'
                }`}
                title="Night (09:00 PM) - Starry Sky"
              >
                🌙 Night
              </button>
            </div>

            {/* Atmosphere / Weather Toggles */}
            <div className="bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700 flex items-center gap-1 shadow-lg">
              <span className="text-[10px] uppercase font-bold text-slate-400 px-2">Atmosphere:</span>
              <button
                onClick={() => setWeatherPreset('sunny')}
                className={`p-1.5 px-2 rounded-lg text-xs font-medium transition flex items-center gap-1 ${
                  weatherPreset === 'sunny' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
                title="Clear Sky"
              >
                <Sun className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </button>
              <button
                onClick={() => setWeatherPreset('misty')}
                className={`p-1.5 px-2 rounded-lg text-xs font-medium transition flex items-center gap-1 ${
                  weatherPreset === 'misty' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
                title="Sahyadri Valley Fog & Mist"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Foggy</span>
              </button>
              <button
                onClick={() => setWeatherPreset('rainy')}
                className={`p-1.5 px-2 rounded-lg text-xs font-medium transition flex items-center gap-1 ${
                  weatherPreset === 'rainy' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
                title="Simulate Rain & Disruption"
              >
                <CloudRain className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Rain</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Simulation & Camera Bar */}
        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
          {/* Route Simulation Controls */}
          <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md px-3 py-2 rounded-xl border border-slate-700/80 shadow-lg flex items-center gap-3">
            <button
              onClick={() => setIsPlayingRoute(!isPlayingRoute)}
              className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition shadow"
              title={isPlayingRoute ? 'Pause Route Simulation' : 'Play Route Simulation'}
            >
              {isPlayingRoute ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-400 font-medium">Speed:</span>
              {[1, 2, 4].map((spd) => (
                <button
                  key={spd}
                  onClick={() => setSimSpeed(spd)}
                  className={`px-2 py-0.5 rounded text-xs font-semibold ${
                    simSpeed === spd ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
            <div className="h-4 w-px bg-slate-700" />
            <span className="text-xs text-emerald-400 font-medium flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
              Simulating Group Route
            </span>
          </div>

          {/* Quick Camera Preset Buttons */}
          <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md px-2 py-1.5 rounded-xl border border-slate-700/80 shadow-lg flex items-center gap-1 flex-wrap">
            <button
              onClick={() => handleCameraPreset('overview')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                cameraView === 'overview' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Valley View
            </button>
            {presetWaypoints.map((wp) => (
              <button
                key={wp.id}
                onClick={() => handleCameraPreset(wp.id, wp)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition max-w-[130px] truncate ${
                  cameraView === wp.id
                    ? 'bg-emerald-900/70 text-emerald-200 border border-emerald-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
                title={wp.name}
              >
                {wp.name}
              </button>
            ))}
          </div>
        </div>

        {/* Orbit Helper Tooltip */}
        <div className="absolute top-16 left-4 pointer-events-none text-[11px] text-slate-400 bg-slate-900/75 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-slate-800 flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-slate-400" />
          Click & drag to rotate • Scroll to zoom
        </div>
      </div>

      {/* Right Sidebar: Waypoints & Landmark Details */}
      <div className="w-full md:w-80 bg-slate-900/95 border-t md:border-t-0 md:border-l border-slate-800 flex flex-col h-full overflow-hidden">
        {/* Day Selector Header */}
        <div className="p-3.5 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              Digital Twin Explorer
            </h4>
            <span className="text-[11px] text-slate-400 font-medium">
              {filteredWaypoints.length} 3D Landmarks
            </span>
          </div>

          <div className="flex flex-wrap gap-1">
            {dayFilterOptions.map((day) => (
              <button
                key={day}
                onClick={() => setSelectedDayFilter(day)}
                className={`px-2.5 py-1 text-xs rounded-lg font-semibold transition flex-1 min-w-[52px] ${
                  selectedDayFilter === day
                    ? 'bg-emerald-600 text-white shadow'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {day === 0 ? 'All' : `Day ${day}`}
              </button>
            ))}
          </div>
        </div>

        {/* Landmark Selection List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {filteredWaypoints.map((wp) => {
            const isSelected = selectedWaypoint?.id === wp.id;
            return (
              <div
                key={wp.id}
                onClick={() => {
                  setSelectedWaypoint(wp);
                  // Focus camera on selected waypoint
                  cameraTargetRef.current.set(wp.x, wp.y, wp.z);
                  cameraRadiusRef.current = 28;
                }}
                className={`p-2.5 rounded-xl border cursor-pointer transition text-left flex items-start gap-2.5 ${
                  isSelected
                    ? 'bg-slate-800/90 border-emerald-500/80 shadow-md ring-1 ring-emerald-500/30'
                    : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-800/50 hover:border-slate-700'
                }`}
              >
                <div
                  className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                    wp.landmark_type === 'fortress'
                      ? 'bg-amber-950/80 text-amber-400 border border-amber-800/40'
                      : wp.landmark_type === 'waterfall'
                      ? 'bg-cyan-950/80 text-cyan-400 border border-cyan-800/40'
                      : wp.landmark_type === 'lake'
                      ? 'bg-sky-950/80 text-sky-400 border border-sky-800/40'
                      : wp.landmark_type === 'orchard'
                      ? 'bg-rose-950/80 text-rose-400 border border-rose-800/40'
                      : 'bg-purple-950/80 text-purple-400 border border-purple-800/40'
                  }`}
                >
                  {wp.landmark_type === 'fortress' && <Landmark className="w-4 h-4" />}
                  {wp.landmark_type === 'waterfall' && <Waves className="w-4 h-4" />}
                  {wp.landmark_type === 'lake' && <Waves className="w-4 h-4" />}
                  {wp.landmark_type === 'orchard' && <Sun className="w-4 h-4" />}
                  {wp.landmark_type === 'viewpoint' && <Mountain className="w-4 h-4" />}
                  {wp.landmark_type === 'resort' && <MapPin className="w-4 h-4" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white truncate">{wp.name}</span>
                    <span className="text-[10px] text-emerald-400 font-mono font-medium">Day {wp.day_number}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{wp.category} • {wp.elevation_m}m MSL</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Landmark Inspector Drawer */}
        {selectedWaypoint && (
          <div className="p-3.5 bg-slate-950 border-t border-slate-800 shrink-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <h5 className="text-white text-xs font-bold">{selectedWaypoint.name}</h5>
                <p className="text-[11px] text-emerald-400 font-mono">
                  {selectedWaypoint.latitude.toFixed(4)}°N, {selectedWaypoint.longitude.toFixed(4)}°E • {selectedWaypoint.elevation_m}m
                </p>
              </div>
              <span className="text-[10px] uppercase font-bold bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                Day {selectedWaypoint.day_number}
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed line-clamp-3 mb-2.5">
              {selectedWaypoint.description}
            </p>

            <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800/80 text-[11px] text-amber-300/90 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
              <span>{selectedWaypoint.weather_impact}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
