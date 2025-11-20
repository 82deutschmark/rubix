
import * as THREE from 'three';
import { RubiksCube } from './entities';
import { getMousePosition } from './utils';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class Game {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  cube: RubiksCube;
  controls: OrbitControls;
  
  raycaster: THREE.Raycaster;

  // Input State
  isDragging = false;
  startPointer = new THREE.Vector2();
  intersectedCubie: THREE.Object3D | null = null;
  intersectedFaceNormal: THREE.Vector3 | null = null;

  constructor() {
    // Setup Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x222222);

    // Setup Camera
    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.set(6, 5, 8);
    this.camera.lookAt(0, 0, 0);

    // Setup Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    document.body.appendChild(this.renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);
    
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
    dirLight.position.set(5, 10, 7);
    this.scene.add(dirLight);

    const backLight = new THREE.DirectionalLight(0xffffff, 0.5);
    backLight.position.set(-5, -5, -5);
    this.scene.add(backLight);

    // Game Objects
    this.cube = new RubiksCube();
    this.scene.add(this.cube);

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.enablePan = false;
    
    // Raycaster
    this.raycaster = new THREE.Raycaster();

    // Resize
    window.addEventListener('resize', this.onWindowResize.bind(this));
    
    // Input
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown.bind(this));
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove.bind(this));
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp.bind(this));
    
    this.animate();
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  getIntersects(event: PointerEvent, objects: THREE.Object3D[]) {
    const { x, y } = getMousePosition(event, this.renderer.domElement);
    this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.camera);
    return this.raycaster.intersectObjects(objects, false);
  }

  onPointerDown(event: PointerEvent) {
    if (this.cube.isAnimating) return;

    // Allow orbital controls only if clicking background
    // We check if we hit the cube
    const intersects = this.getIntersects(event, this.cube.cubies);

    if (intersects.length > 0) {
      // Clicked on cube
      this.controls.enabled = false;
      this.isDragging = true;
      this.intersectedCubie = intersects[0].object;
      this.intersectedFaceNormal = intersects[0].face?.normal?.clone() || null;
      this.startPointer.set(event.clientX, event.clientY);
    } else {
      this.controls.enabled = true;
    }
  }

  onPointerMove(event: PointerEvent) {
    if (!this.isDragging || !this.intersectedCubie || !this.intersectedFaceNormal || this.cube.isAnimating) return;

    const deltaX = event.clientX - this.startPointer.x;
    const deltaY = event.clientY - this.startPointer.y;
    
    const dragDistance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    if (dragDistance < 10) return; // Threshold

    // Determine rotation
    this.handleCubeInteraction(deltaX, deltaY);
    
    // Reset drag state to prevent multiple triggers from one stroke
    this.isDragging = false;
    this.controls.enabled = true;
  }

  onPointerUp() {
    this.isDragging = false;
    this.controls.enabled = true;
  }

  handleCubeInteraction(dx: number, dy: number) {
    if (!this.intersectedCubie || !this.intersectedFaceNormal) return;

    // Transform normal to world space to understand orientation
    // The cubie is rotated, so we need its world rotation
    // But the face normal provided by Raycaster intersection is usually in local space?
    // Raycaster intersect.face.normal is in local space.
    // We need world normal.
    
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(this.intersectedCubie.matrixWorld);
    const worldNormal = this.intersectedFaceNormal.clone().applyMatrix3(normalMatrix).normalize();
    
    // Round world normal to nearest axis to handle slight alignments
    const nx = Math.abs(worldNormal.x) > 0.8 ? Math.sign(worldNormal.x) : 0;
    const ny = Math.abs(worldNormal.y) > 0.8 ? Math.sign(worldNormal.y) : 0;
    const nz = Math.abs(worldNormal.z) > 0.8 ? Math.sign(worldNormal.z) : 0;

    // Determine potential movement axes using screen projection
    // We project the world axes that are NOT the normal onto the screen vectors
    
    // Define basis vectors
    const axes = [
      new THREE.Vector3(1, 0, 0), // X
      new THREE.Vector3(0, 1, 0), // Y
      new THREE.Vector3(0, 0, 1), // Z
    ];

    // Find the indexes of axes parallel to the face. The normal axis is perpendicular.
    // e.g. if Normal is X(1,0,0), we want axes Y and Z options.
    const layoutAxes = [];
    for (let i=0; i<3; i++) {
      if (Math.abs(axes[i].dot(worldNormal)) < 0.5) {
        layoutAxes.push({ vec: axes[i], name: ['x', 'y', 'z'][i] });
      }
    }

    if (layoutAxes.length !== 2) return; // Should allow 2 axes on a face

    // Project these two axes to screen space to compare with mouse drag
    const screenVectors = layoutAxes.map(axisObj => {
      const v = axisObj.vec.clone();
      // Project: (0,0,0) -> Screen, (v) -> Screen. diff is direction
      v.project(this.camera);
      return { 
        ...axisObj, 
        screenX: v.x, 
        screenY: v.y // Normalized device coord (-1..1), matching aspect requires care but direction is key
      };
      // Wait, direction depends on position. 
      // Better: project the specific cubie center, and cubie center + axis vector
    });

    // Refined projection
    const origin = this.intersectedCubie.getWorldPosition(new THREE.Vector3());
    origin.project(this.camera);
    
    const projectedAxes = layoutAxes.map(axisObj => {
      const p = this.intersectedCubie!.getWorldPosition(new THREE.Vector3());
      p.add(axisObj.vec);
      p.project(this.camera);
      
      // Vector in screen NDC
      let sx = p.x - origin.x;
      let sy = p.y - origin.y;
      
      // Convert NDC delta to pixel-aspect-aware ratio or just use signs?
      // Aspect: x is width, y is height. 
      // Visual angle is usually what controls feel.
      // Let's just use the raw NDC vector directions vs mouse delta.
      
      // Normalize
      const len = Math.sqrt(sx*sx + sy*sy);
      return { 
        name: axisObj.name, 
        vec: axisObj.vec, // World axis
        dx: sx / len, 
        dy: sy / len 
      };
    });

    // User mouse delta normalized
    const mLen = Math.sqrt(dx*dx + dy*dy);
    const mdx = (dx / mLen); // Mouse X (right is +)
    const mdy = -(dy / mLen); // Mouse Y (up is +, but in pixel coords down is +)
    // Note: THREE screen coords Y is up+. HTML clientY is down+. 
    // My mdy here should be consistent with THREE Y.
    // input dy is (curr - start). If moved down, dy > 0. mdy should be negative.
    
    // Find best dot product matches
    let bestAxis = null;
    let maxDot = -1;
    let direction = 1;

    projectedAxes.forEach(ax => {
      // Check parallel
      const dot = Math.abs(ax.dx * mdx + ax.dy * mdy);
      if (dot > maxDot) {
        maxDot = dot;
        bestAxis = ax;
        // Check direction along axis
        // Dot product signed
        const signedDot = ax.dx * mdx + ax.dy * mdy;
        direction = signedDot > 0 ? 1 : -1;
      }
    });

    if (!bestAxis || maxDot < 0.5) return; // Not distinctive enough

    // Now we know usage moved along `bestAxis`.
    // The ROTATION axis is the Cross Product of (Normal, MovementAxis).
    // e.g. Normal Z, Move X -> Rotate around Y.
    const moveAxisVec = bestAxis.vec;
    const rotationAxisVec = new THREE.Vector3().crossVectors(worldNormal, moveAxisVec);

    // Identify rotation axis name
    let rotAxisName: 'x'|'y'|'z' = 'x';
    if (Math.abs(rotationAxisVec.y) > 0.8) rotAxisName = 'y';
    else if (Math.abs(rotationAxisVec.z) > 0.8) rotAxisName = 'z';

    // Determine Slice Index
    // The slice is determined by the position of the cubie along the rotation axis
    const pos = this.intersectedCubie.position; // Local position (which aligns with grid if solved)
    // We need the integer index
    let sliceIndex = Math.round(pos[rotAxisName]);

    // Determine Rotation Direction (Clockwise/Counter)
    // Cross product logic:
    // RotAxis = Normal x MoveDir.
    // If we move in +MoveDir, we rotate around +RotAxis?
    // It depends on the handedness.
    // Visual check: Normal Z (Front), Move X (Right). Cross=Y. 
    // Moving a sticker on Front face to the Right means the whole vertical slice spins around Y.
    // Looking from top (Y+): Front face moves right -> Clockwise set? 
    // Actually, Front face moves right means rotation around -Y (Right Hand Rule)?
    // Let's trail-and-error the sign or deduce strict math.
    // Only 2 possibilities.
    
    // Mathematical derivation:
    // Torque T = r x F. Here T is rotation axis.
    // If we push the face at `worldNormal` in direction `moveAxisVec`.
    // This is conceptually similar to sliding the belt.
    
    // Let's define standard:
    // dir = direction from mouse projection analysis (1 or -1 along the visual axis)
    // But screen projection flips things depending on view. 
    
    // Heuristic which is robust:
    // Calculate the predicted new position of the sticker center if rotated +90 deg.
    // Transform that point to screen.
    // If vector to that point aligns with mouse drag, then +90. Else -90 available.
    
    // Let's try simpler sign logic based on coordinate axes if possible, otherwise Heuristic.
    // Let's use the Heuristic:
    // 1. Simulate +90 deg rotation of the 'intersectedCubie' around 'rotAxisName'.
    // 2. Get its new world pos.
    // 3. Project to screen.
    // 4. Get vector from old screen pos to new screen pos.
    // 5. Dot product with mouse delta. If > 0, assume +1 (90deg). Else -1 (-90deg).
    
    // We can simply assume +1 direction for now, pass it to a verificator?
    // Or just calculate it here.
    
    // Get local axis vector
    const rotAxisVecLocal = new THREE.Vector3();
    rotAxisVecLocal[rotAxisName] = 1;
    
    // Center of rotation for this slice is simply removing the component of that axis?
    // Actually pivot is (0,0,0).
    // Current pos: P. New pos P' = P rotated 90 deg around axis.
    const p = this.intersectedCubie.position.clone();
    const pRot = p.clone().applyAxisAngle(rotAxisVecLocal, Math.PI/2 * 0.1); // Small step to check direction
    
    // Project P and PRot
    p.applyMatrix4(this.cube.matrixWorld).project(this.camera);
    pRot.applyMatrix4(this.cube.matrixWorld).project(this.camera);
    
    const idealDx = pRot.x - p.x;
    const idealDy = pRot.y - p.y;
    
    // Mouse Drag (normalized)
    const dot = idealDx * mdx + idealDy * mdy;
    const finalDir = dot > 0 ? -1 : 1; // Inverted? ThreeJS rotation vs visual drag usually requires testing. 
    // Let's assign 1 if dot > 0 initially. 
    // Wait. If I drag right, and the piece moves right, that's dot > 0. 
    // I want the rotation that causes that.
    // My simulation used +Angle. If dot > 0, then +Angle corresponds to drag.
    
    const rotDir = dot > 0 ? -1 : 1; 
    // Note: Rotation direction in Threejs: Counter Clockwise is positive.
    
    this.cube.rotateSlice(rotAxisName, sliceIndex, rotDir);
  }
  
  async scramble(moveCount: number = 60) {
    if (this.cube.isAnimating) return;
    const axes: ('x'|'y'|'z')[] = ['x','y','z'];
    const indices = [-1, 0, 1];
    const dirs = [1, -1];
    
    const count = moveCount;
    for (let i=0; i<count; i++) {
      const ax = axes[Math.floor(Math.random()*3)];
      const idx = indices[Math.floor(Math.random()*3)];
      const d = dirs[Math.floor(Math.random()*2)];
      await this.cube.rotateSlice(ax, idx, d, 100);
    }
  }
  
  async reset() {
     // Easiest way: recreate cube or reverse moves?
     // Recreating is safer.
     this.scene.remove(this.cube);
     this.cube = new RubiksCube();
     this.scene.add(this.cube);
  }

  async autoSolve() {
    if (this.cube.isAnimating) return;
    await this.cube.autoSolve();
  }

  animate() {
    requestAnimationFrame(this.animate.bind(this));
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
