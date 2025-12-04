<script>
  import { onMount } from 'svelte';

  export let highlightedCategory = null;

  let canvas;
  let scene, camera, renderer, wrxModel;
  let animationFrame;

  // Part locations on the car (relative coordinates)
  const PART_LOCATIONS = {
    engine: { x: 0, y: 0.5, z: 1.5 },
    exhaust: { x: 0, y: -0.3, z: -2 },
    turbo: { x: -0.5, y: 0.3, z: 1 },
    intake: { x: 0.5, y: 0.5, z: 1.2 },
    intercooler: { x: 0, y: 0, z: 2.2 },
    cooling: { x: 0, y: 0, z: 2.5 },
    suspension: { x: 0, y: -0.8, z: 0 },
    wheels: { x: 1, y: -0.9, z: 0 },
    brakes: { x: 1, y: -0.7, z: 1 },
    interior: { x: 0, y: 0.2, z: 0 },
    exterior: { x: 0, y: 0.5, z: 0 },
    fuel: { x: -0.8, y: -0.2, z: -1.5 },
    drivetrain: { x: 0, y: -0.5, z: 0 },
    tuning: { x: 0.8, y: 0.2, z: 1 }
  };

  onMount(() => {
    // Wait a bit for Three.js to load from CDN
    setTimeout(() => {
      if (typeof window.THREE !== 'undefined') {
        initScene();
        createWRXModel();
        animate();
      } else {
        console.error('Three.js not loaded');
      }
    }, 100);

    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
      if (renderer) {
        renderer.dispose();
      }
    };
  });

  function initScene() {
    const THREE = window.THREE;

    const width = canvas.parentElement.clientWidth;
    const height = canvas.parentElement.clientHeight;

    // Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.Fog(0x000000, 5, 15);

    // Camera
    camera = new THREE.PerspectiveCamera(
      45,
      width / height,
      0.1,
      1000
    );
    camera.position.set(4, 2, 6);
    camera.lookAt(0, 0, 0);

    // Renderer
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);

    // Lights
    const ambientLight = new THREE.AmbientLight(0x404040, 1);
    scene.add(ambientLight);

    const frontLight = new THREE.DirectionalLight(0xffffff, 1);
    frontLight.position.set(5, 5, 5);
    scene.add(frontLight);

    const backLight = new THREE.DirectionalLight(0xff3200, 0.5);
    backLight.position.set(-5, 3, -5);
    scene.add(backLight);

    const orangeLight = new THREE.PointLight(0xff8c00, 1, 10);
    orangeLight.position.set(0, 2, 3);
    scene.add(orangeLight);

    // Handle window resize
    window.addEventListener('resize', onWindowResize);
  }

  function createWRXModel() {
    const THREE = window.THREE;

    // Create a simplified WRX model using primitives
    wrxModel = new THREE.Group();

    // Car body (main chassis)
    const bodyGeometry = new THREE.BoxGeometry(1.8, 0.8, 4);
    const bodyMaterial = new THREE.MeshPhongMaterial({
      color: 0x1a1a2e,
      shininess: 100,
      emissive: 0x0a0a0f
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0;
    wrxModel.add(body);

    // Roof/cabin
    const roofGeometry = new THREE.BoxGeometry(1.6, 0.7, 2.5);
    const roofMaterial = new THREE.MeshPhongMaterial({
      color: 0x1a1a2e,
      shininess: 100
    });
    const roof = new THREE.Mesh(roofGeometry, roofMaterial);
    roof.position.set(0, 0.75, -0.3);
    wrxModel.add(roof);

    // Hood
    const hoodGeometry = new THREE.BoxGeometry(1.7, 0.1, 1.5);
    const hoodMaterial = new THREE.MeshPhongMaterial({
      color: 0x1a1a2e,
      shininess: 120,
      emissive: 0x050510
    });
    const hood = new THREE.Mesh(hoodGeometry, hoodMaterial);
    hood.position.set(0, 0.45, 1.5);
    wrxModel.add(hood);

    // Hood scoop (iconic WRX feature)
    const scoopGeometry = new THREE.BoxGeometry(0.6, 0.2, 0.8);
    const scoopMaterial = new THREE.MeshPhongMaterial({
      color: 0x0a0a0f,
      emissive: 0xff3200,
      emissiveIntensity: 0.2
    });
    const scoop = new THREE.Mesh(scoopGeometry, scoopMaterial);
    scoop.position.set(0, 0.55, 1.5);
    wrxModel.add(scoop);

    // Wheels
    const wheelGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16);
    const wheelMaterial = new THREE.MeshPhongMaterial({
      color: 0x222222,
      shininess: 80
    });

    const wheelPositions = [
      { x: 1, z: 1.2 },
      { x: -1, z: 1.2 },
      { x: 1, z: -1.2 },
      { x: -1, z: -1.2 }
    ];

    wheelPositions.forEach(pos => {
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial.clone());
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(pos.x, -0.6, pos.z);
      wrxModel.add(wheel);

      // Brake discs (glowing red)
      const discGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16);
      const discMaterial = new THREE.MeshPhongMaterial({
        color: 0x660000,
        emissive: 0xff0000,
        emissiveIntensity: 0.3,
        shininess: 100
      });
      const disc = new THREE.Mesh(discGeometry, discMaterial);
      disc.rotation.z = Math.PI / 2;
      disc.position.set(pos.x > 0 ? pos.x + 0.15 : pos.x - 0.15, -0.6, pos.z);
      wrxModel.add(disc);
    });

    // Front bumper
    const bumperGeometry = new THREE.BoxGeometry(1.9, 0.3, 0.3);
    const bumperMaterial = new THREE.MeshPhongMaterial({
      color: 0x1a1a2e,
      shininess: 100
    });
    const frontBumper = new THREE.Mesh(bumperGeometry, bumperMaterial);
    frontBumper.position.set(0, -0.3, 2.15);
    wrxModel.add(frontBumper);

    // Rear bumper with exhaust
    const rearBumper = new THREE.Mesh(bumperGeometry, bumperMaterial);
    rearBumper.position.set(0, -0.3, -2.15);
    wrxModel.add(rearBumper);

    // Exhaust tips
    const exhaustGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.4, 16);
    const exhaustMaterial = new THREE.MeshPhongMaterial({
      color: 0x444444,
      metalness: 0.8,
      emissive: 0xff3200,
      emissiveIntensity: 0.1
    });

    [-0.5, 0.5].forEach(x => {
      const exhaust = new THREE.Mesh(exhaustGeometry, exhaustMaterial.clone());
      exhaust.rotation.x = Math.PI / 2;
      exhaust.position.set(x, -0.4, -2.3);
      wrxModel.add(exhaust);
    });

    // Add part highlight markers (invisible by default)
    createPartMarkers();

    scene.add(wrxModel);
  }

  function createPartMarkers() {
    const THREE = window.THREE;

    Object.entries(PART_LOCATIONS).forEach(([category, position]) => {
      // Glowing sphere marker
      const markerGeometry = new THREE.SphereGeometry(0.15, 16, 16);
      const markerMaterial = new THREE.MeshBasicMaterial({
        color: 0xff3200,
        transparent: true,
        opacity: 0
      });
      const marker = new THREE.Mesh(markerGeometry, markerMaterial);
      marker.position.set(position.x, position.y, position.z);
      marker.name = `marker-${category}`;
      wrxModel.add(marker);

      // Glowing ring around marker
      const ringGeometry = new THREE.RingGeometry(0.2, 0.25, 32);
      const ringMaterial = new THREE.MeshBasicMaterial({
        color: 0xff8c00,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.position.set(position.x, position.y, position.z);
      ring.rotation.x = -Math.PI / 2;
      ring.name = `ring-${category}`;
      wrxModel.add(ring);
    });
  }

  function animate() {
    animationFrame = requestAnimationFrame(animate);

    // Slow rotation
    if (wrxModel) {
      wrxModel.rotation.y += 0.003;
    }

    // Pulse highlighted part markers
    if (highlightedCategory && wrxModel) {
      const marker = wrxModel.getObjectByName(`marker-${highlightedCategory}`);
      const ring = wrxModel.getObjectByName(`ring-${highlightedCategory}`);

      if (marker) {
        const pulse = Math.sin(Date.now() * 0.005) * 0.5 + 0.5;
        marker.material.opacity = pulse * 0.8 + 0.2;
        marker.scale.set(1 + pulse * 0.3, 1 + pulse * 0.3, 1 + pulse * 0.3);
      }

      if (ring) {
        const pulse = Math.sin(Date.now() * 0.005) * 0.5 + 0.5;
        ring.material.opacity = pulse * 0.6;
        ring.rotation.z += 0.02;
      }
    }

    // Hide markers for other categories
    if (wrxModel) {
      wrxModel.children.forEach(child => {
        if (child.name && child.name.startsWith('marker-') || child.name.startsWith('ring-')) {
          const category = child.name.split('-')[1];
          if (category !== highlightedCategory) {
            child.material.opacity = 0;
          }
        }
      });
    }

    renderer.render(scene, camera);
  }

  function onWindowResize() {
    if (!camera || !renderer || !canvas) return;

    const width = canvas.parentElement.clientWidth;
    const height = canvas.parentElement.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }

  $: if (highlightedCategory && wrxModel) {
    // Zoom camera to highlighted part
    const location = PART_LOCATIONS[highlightedCategory];
    if (location) {
      camera.position.set(
        location.x + 3,
        location.y + 1.5,
        location.z + 4
      );
      camera.lookAt(location.x, location.y, location.z);
    }
  }
</script>

<div class="viewer-container">
  <canvas bind:this={canvas}></canvas>

  {#if highlightedCategory}
    <div class="part-label">
      <div class="label-glow"></div>
      <span class="label-text">{highlightedCategory.toUpperCase()}</span>
    </div>
  {/if}
</div>

<style>
  .viewer-container {
    position: relative;
    width: 100%;
    height: 100%;
    min-height: 600px;
    overflow: hidden;
    border-radius: 20px;
    background: linear-gradient(135deg, #000 0%, #1a0a0a 50%, #000 100%);
    box-shadow:
      0 10px 50px rgba(0, 0, 0, 0.5),
      0 0 100px rgba(255, 50, 0, 0.3),
      inset 0 0 100px rgba(255, 50, 0, 0.1);
    border: 3px solid #ff3200;
  }

  canvas {
    width: 100% !important;
    height: 100% !important;
    display: block;
  }

  .part-label {
    position: absolute;
    bottom: 2rem;
    left: 50%;
    transform: translateX(-50%);
    padding: 1rem 2rem;
    background: rgba(0, 0, 0, 0.8);
    border: 2px solid #ff3200;
    border-radius: 30px;
    font-family: 'Orbitron', sans-serif;
    font-size: 1.5rem;
    font-weight: 700;
    letter-spacing: 0.2em;
    color: #fff;
    text-shadow: 0 0 20px rgba(255, 50, 0, 0.8);
    box-shadow: 0 0 40px rgba(255, 50, 0, 0.6);
    animation: labelPulse 2s ease-in-out infinite;
    z-index: 10;
  }

  .label-glow {
    position: absolute;
    inset: -10px;
    background: radial-gradient(circle, rgba(255, 50, 0, 0.4) 0%, transparent 70%);
    border-radius: 30px;
    z-index: -1;
    animation: glowPulse 2s ease-in-out infinite;
  }

  @keyframes labelPulse {
    0%, 100% {
      transform: translateX(-50%) scale(1);
    }
    50% {
      transform: translateX(-50%) scale(1.05);
    }
  }

  @keyframes glowPulse {
    0%, 100% {
      opacity: 0.6;
    }
    50% {
      opacity: 1;
    }
  }
</style>
