
import * as THREE from 'three';
import { COLORS, easeInOutCubic } from './utils';

export class RubiksCube extends THREE.Group {
  // We track the 27 cubies.
  // Positions range from -1, 0, 1 in local space x,y,z
  cubies: THREE.Mesh[] = [];
  moveHistory: { axis: 'x'|'y'|'z'; index: number; direction: number }[] = [];
  isAnimating: boolean = false;
  
  // Pivot helper for rotation
  pivot: THREE.Object3D;

  // Logical size
  dimension = 3;

  constructor() {
    super();
    this.pivot = new THREE.Object3D();
    this.pivot.rotation.order = 'XYZ';
    this.add(this.pivot); // Temporarily attached during rotations maybe?
    // actually pivot will just be added to Scene or self temporary
    
    this.createCubies();
  }

  // Helper to create the rounded-ish box texture look using geometry
  private createCubies() {
    // Material Array Order: +x, -x, +y, -y, +z, -z
    // Right, Left, Top, Bottom, Front, Back
    
    const materialBase = new THREE.MeshStandardMaterial({ 
      color: COLORS.cubeBase, 
      roughness: 0.6,
      metalness: 0.1 
    });

    // We will clone this geometry
    const geometry = new THREE.BoxGeometry(0.96, 0.96, 0.96); 

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          
          // Determine face colors based on initial position
          const materials = [
            x === 1 ? new THREE.MeshStandardMaterial({ color: COLORS.R }) : materialBase,
            x === -1 ? new THREE.MeshStandardMaterial({ color: COLORS.L }) : materialBase,
            y === 1 ? new THREE.MeshStandardMaterial({ color: COLORS.U }) : materialBase,
            y === -1 ? new THREE.MeshStandardMaterial({ color: COLORS.D }) : materialBase,
            z === 1 ? new THREE.MeshStandardMaterial({ color: COLORS.F }) : materialBase,
            z === -1 ? new THREE.MeshStandardMaterial({ color: COLORS.B }) : materialBase,
          ];

          const mesh = new THREE.Mesh(geometry, materials);
          mesh.position.set(x, y, z);
          
          // Store logical user data for picking
          mesh.userData = { isCubie: true, originalPosition: new THREE.Vector3(x, y, z) };
          
          this.cubies.push(mesh);
          this.add(mesh);
        }
      }
    }
  }

  // axis: 'x' | 'y' | 'z'
  // index: -1, 0, 1 (the coordinate of the slice)
  // direction: 1 or -1 (multiplier for 90 degrees)
  // duration: ms
  async rotateSlice(axis: 'x'|'y'|'z', index: number, direction: number, duration: number = 300, record: boolean = true): Promise<void> {
    if (this.isAnimating) return;
    if (record) {
      this.moveHistory.push({ axis, index, direction });
    }
    this.isAnimating = true;

    // Find involved cubies
    // We need to check world position or local position? 
    // Since we only rotate slices by 90 deg, local positions stay relatively aligned to grid 
    // BUT floating point errors happen. We maintain everything in this.group local space.
    
    const epsilon = 0.1;
    const activeCubies: THREE.Mesh[] = [];

    this.cubies.forEach(c => {
      // Get position relative to the cube center
      // Since cubies are children of 'this', c.position is the local position
      if (Math.abs(c.position[axis] - index) < epsilon) {
        activeCubies.push(c);
      }
    });

    // Attach to pivot
    this.pivot.rotation.set(0, 0, 0);
    this.parent?.add(this.pivot); // Attach pivot to world/scene so it has neutral transform
    // Align pivot to this group transform
    this.pivot.position.copy(this.position);
    this.pivot.quaternion.copy(this.quaternion);
    this.pivot.scale.copy(this.scale);
    
    // Reparent active cubies to pivot
    activeCubies.forEach(c => {
      this.pivot.attach(c);
    });

    // Animate
    const startRotation = 0;
    const targetRotation = (Math.PI / 2) * direction; 
    
    const startTime = performance.now();

    return new Promise<void>((resolve) => {
      const animate = (time: number) => {
        const elapsed = time - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeInOutCubic(progress);
        
        this.pivot.rotation[axis] = startRotation + (targetRotation - startRotation) * eased;
        this.pivot.updateMatrixWorld();

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          // Finish
          this.pivot.rotation[axis] = targetRotation;
          this.pivot.updateMatrixWorld();
          
          // Reparent back to main group
          activeCubies.forEach(c => {
            this.attach(c); // Attach back to 'this' (RubiksCube group)
            // Snap positions/rotations to integers to prevent drift
            c.position.x = Math.round(c.position.x);
            c.position.y = Math.round(c.position.y);
            c.position.z = Math.round(c.position.z);
            
            // Round rotation to nearest 90 deg (PI/2)
            const euler = new THREE.Euler().setFromQuaternion(c.quaternion);
            c.rotation.set(
              Math.round(euler.x / (Math.PI/2)) * (Math.PI/2),
              Math.round(euler.y / (Math.PI/2)) * (Math.PI/2),
              Math.round(euler.z / (Math.PI/2)) * (Math.PI/2)
            );
            c.updateMatrix();
          });
          
          this.isAnimating = false;
          resolve();
        }
      };
      requestAnimationFrame(animate);
    });
  }

  async autoSolve(durationPerMove: number = 150): Promise<void> {
    if (this.isAnimating) return;
    const moves = [...this.moveHistory];
    this.moveHistory = [];
    for (let i = moves.length - 1; i >= 0; i--) {
      const move = moves[i];
      await this.rotateSlice(move.axis, move.index, -move.direction, durationPerMove, false);
    }
  }
}
