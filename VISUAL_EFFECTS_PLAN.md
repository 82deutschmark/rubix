# Rubik's Cube Visual Effects Transformation Plan

**Goal:** Transform the interactive Rubik's Cube into a stunning visual centerpiece for MarkSite
**Status:** Planning Phase
**Last Updated:** 2025-11-20

---

## Table of Contents
- [Overview](#overview)
- [Phase 1: Core Auto-Solve Functionality](#phase-1-core-auto-solve-functionality)
- [Phase 2: Visual Enhancements](#phase-2-visual-enhancements)
- [Phase 3: Advanced Effects & Polish](#phase-3-advanced-effects--polish)
- [Phase 4: Integration & Optimization](#phase-4-integration--optimization)
- [Quick Win Alternative](#quick-win-alternative)
- [Implementation Timeline](#implementation-timeline)
- [Cool Factor Analysis](#cool-factor-analysis)
- [MarkSite Integration](#marksite-integration)
- [File Structure](#file-structure)

---

## Overview

This plan outlines the transformation of the current Rubik's Cube demo into an eye-catching, self-solving visual experience perfect for use as a hero section or background element on a personal website.

### Current State
- ✅ Working 3D Rubik's Cube with Three.js
- ✅ Manual interaction (drag to rotate slices)
- ✅ Scramble functionality (20 random moves)
- ✅ Basic lighting and materials
- ❌ No auto-solve capability
- ❌ No advanced visual effects
- ❌ No state tracking

### Target State
- 🎯 Continuously auto-solving cube (scramble → solve → celebrate → repeat)
- 🎯 Stunning visual effects (particles, bloom, dynamic lighting)
- 🎯 Multiple color themes (Neon, Cyberpunk, Galaxy, etc.)
- 🎯 Performance-optimized for background use
- 🎯 Easy to embed in MarkSite

---

## Phase 1: Core Auto-Solve Functionality

**Goal:** Make the cube continuously scramble and solve itself
**Duration:** 1 week
**Cool Factor:** 6→7/10

### 1.1 State Tracking System

**File:** `/src/solver/CubeState.ts`

Track the logical state of the cube (which stickers are where) independently of the visual representation.

```typescript
class CubeState {
  private state: Map<string, string>  // 54 stickers (6 faces × 9 stickers)

  constructor() {
    this.state = this.createSolvedState()
  }

  // Apply a move to the state
  applyMove(move: Move): void

  // Check if cube is in solved state
  isSolved(): boolean

  // Create a copy of current state
  clone(): CubeState

  // Read state from cubie positions/rotations
  fromCubiePositions(cubies: THREE.Mesh[]): void

  // Get state as string notation
  toNotation(): string
}
```

**Key Features:**
- Maps 3D transforms → logical sticker positions
- Validates solved state (all faces uniform color)
- Supports move application without visual rendering
- Handles edge cases with floating-point precision

**Complexity:** Medium
**Estimated Time:** 2 days

---

### 1.2 Solver Algorithm

**File:** `/src/solver/LayerSolver.ts`

Implement a layer-by-layer solving algorithm (beginner's method).

```typescript
class LayerSolver {
  solve(state: CubeState): Move[] {
    const moves: Move[] = []

    // Step 1: White cross (4-8 moves)
    this.solveWhiteCross(state, moves)

    // Step 2: White corners (12-20 moves)
    this.solveWhiteCorners(state, moves)

    // Step 3: Middle layer edges (16-24 moves)
    this.solveMiddleLayer(state, moves)

    // Step 4: Yellow cross (8-12 moves)
    this.solveYellowCross(state, moves)

    // Step 5: Yellow edges (8-12 moves)
    this.solveYellowEdges(state, moves)

    // Step 6: Position yellow corners (8-12 moves)
    this.positionYellowCorners(state, moves)

    // Step 7: Orient yellow corners (8-12 moves)
    this.orientYellowCorners(state, moves)

    return moves  // Total: 60-100 moves
  }
}
```

**Why Layer-by-Layer?**
- Predictable move count (60-100 moves)
- Visually impressive to watch
- No external dependencies
- Educational value

**Alternative:** Use `cube.js` library for optimal 20-move solutions
- ✅ Pros: Minimal moves, faster
- ❌ Cons: External dependency, less "showy"

**Complexity:** High
**Estimated Time:** 3-4 days

---

### 1.3 Auto-Loop Controller

**File:** `/src/core/AutoSolver.ts`

Orchestrates the continuous scramble → solve → celebrate loop.

```typescript
interface AutoSolverConfig {
  scrambleMoves: number        // 20-30
  moveSpeed: number            // 150-300ms per move
  pauseAfterScramble: number   // 1000ms
  pauseAfterSolve: number      // 2000ms
  enableEffects: boolean       // For Phase 2+
}

class AutoSolver {
  private cube: RubiksCube
  private solver: LayerSolver
  private state: CubeState
  private isRunning: boolean = false

  async start(config: AutoSolverConfig): Promise<void> {
    this.isRunning = true

    while (this.isRunning) {
      await this.scramble(config.scrambleMoves, config.moveSpeed)
      await this.pause(config.pauseAfterScramble)

      await this.solve(config.moveSpeed)
      await this.pause(config.pauseAfterSolve)

      await this.celebrate()  // Phase 2+
    }
  }

  async scramble(moves: number, speed: number): Promise<void> {
    for (let i = 0; i < moves; i++) {
      const move = this.randomMove()
      await this.executeMove(move, speed)
    }
  }

  async solve(speed: number): Promise<void> {
    const moves = this.solver.solve(this.state)

    for (const move of moves) {
      await this.executeMove(move, speed)
    }
  }

  stop(): void {
    this.isRunning = false
  }
}
```

**Complexity:** Medium
**Estimated Time:** 1 day

---

### 1.4 Move Queue System

**File:** `/src/entities.ts` (modify existing)

Allow moves to be queued and executed sequentially.

```typescript
class RubiksCube extends THREE.Group {
  private moveQueue: Move[] = []
  private isProcessingQueue: boolean = false

  async queueMove(move: Move): Promise<void> {
    this.moveQueue.push(move)

    if (!this.isProcessingQueue) {
      this.processQueue()
    }
  }

  private async processQueue(): Promise<void> {
    this.isProcessingQueue = true

    while (this.moveQueue.length > 0) {
      const move = this.moveQueue.shift()!
      await this.rotateSlice(
        move.axis,
        move.index,
        move.direction,
        move.speed
      )
    }

    this.isProcessingQueue = false
  }
}
```

**Complexity:** Low
**Estimated Time:** 0.5 days

---

## Phase 2: Visual Enhancements

**Goal:** Add eye-catching visual effects
**Duration:** 1 week
**Cool Factor:** 8→9/10

### 2.1 Enhanced Lighting System

**File:** `/src/effects/LightingManager.ts`

Replace basic lighting with dynamic, colorful illumination.

```typescript
class LightingManager {
  private scene: THREE.Scene
  private rimLights: THREE.PointLight[] = []
  private mainSpotlight: THREE.SpotLight

  setupDynamicLighting(): void {
    // 1. Colored rim lights (rotating around cube)
    const colors = [0x00ffff, 0xff00ff, 0xffff00, 0x00ff00]

    colors.forEach((color, i) => {
      const light = new THREE.PointLight(color, 0.5, 20)
      const angle = (i / colors.length) * Math.PI * 2

      light.position.set(
        Math.cos(angle) * 5,
        Math.sin(angle * 0.5) * 3,
        Math.sin(angle) * 5
      )

      this.rimLights.push(light)
      this.scene.add(light)
    })

    // 2. Main spotlight following camera
    this.mainSpotlight = new THREE.SpotLight(0xffffff, 2)
    this.mainSpotlight.angle = Math.PI / 6
    this.mainSpotlight.penumbra = 0.3
    this.mainSpotlight.castShadow = true
    this.scene.add(this.mainSpotlight)

    // 3. Hemisphere light for ambient fill
    const hemiLight = new THREE.HemisphereLight(0x7799ff, 0xff7700, 0.4)
    this.scene.add(hemiLight)
  }

  animate(time: number): void {
    // Slowly rotate rim lights
    this.rimLights.forEach((light, i) => {
      const phase = (i / this.rimLights.length) * Math.PI * 2
      const angle = time * 0.0003 + phase

      light.position.x = Math.cos(angle) * 5
      light.position.z = Math.sin(angle) * 5
    })
  }
}
```

**Effects:**
- ✨ Colored rim lights rotating around cube
- 💡 Dynamic spotlight following camera
- 🌈 Hemisphere lighting for depth

**Complexity:** Low-Medium
**Estimated Time:** 1 day

---

### 2.2 Enhanced Materials

**File:** `/src/materials/CubeMaterials.ts`

Upgrade cube materials with advanced rendering properties.

```typescript
class CubeMaterials {
  static createStickerMaterial(
    color: number,
    variant: 'glossy' | 'matte' | 'iridescent' | 'holographic'
  ): THREE.Material {
    switch(variant) {
      case 'glossy':
        return new THREE.MeshPhysicalMaterial({
          color,
          roughness: 0.1,
          metalness: 0.3,
          clearcoat: 1.0,
          clearcoatRoughness: 0.1,
          reflectivity: 0.8
        })

      case 'iridescent':
        return new THREE.MeshPhysicalMaterial({
          color,
          roughness: 0.2,
          metalness: 0.1,
          iridescence: 1.0,
          iridescenceIOR: 1.3,
          iridescenceThicknessRange: [100, 800]
        })

      case 'holographic':
        // Custom shader for rainbow effects
        return new THREE.ShaderMaterial({
          uniforms: {
            time: { value: 0 },
            baseColor: { value: new THREE.Color(color) }
          },
          vertexShader: `
            varying vec3 vNormal;
            varying vec3 vPosition;

            void main() {
              vNormal = normalize(normalMatrix * normal);
              vPosition = position;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform float time;
            uniform vec3 baseColor;
            varying vec3 vNormal;
            varying vec3 vPosition;

            void main() {
              float fresnel = pow(1.0 - dot(vNormal, vec3(0,0,1)), 3.0);

              vec3 rainbow = vec3(
                sin(vPosition.x * 2.0 + time) * 0.5 + 0.5,
                sin(vPosition.y * 2.0 + time + 2.0) * 0.5 + 0.5,
                sin(vPosition.z * 2.0 + time + 4.0) * 0.5 + 0.5
              );

              gl_FragColor = vec4(mix(baseColor, rainbow, fresnel * 0.3), 1.0);
            }
          `
        })

      default:
        return new THREE.MeshStandardMaterial({ color })
    }
  }
}
```

**Material Options:**
- 💎 **Glossy:** High reflectivity, clearcoat
- 🌈 **Iridescent:** Color-shifting based on angle
- ✨ **Holographic:** Custom shader with rainbow Fresnel
- 🎨 **Matte:** Standard material (current)

**Complexity:** Medium
**Estimated Time:** 1 day

---

### 2.3 Basic Particle System

**File:** `/src/effects/ParticleSystem.ts`

Add particle effects for trails and explosions.

```typescript
class ParticleSystem {
  private particles: THREE.Points
  private particleCount: number = 1000
  private geometry: THREE.BufferGeometry

  constructor(scene: THREE.Scene) {
    this.geometry = new THREE.BufferGeometry()

    const positions = new Float32Array(this.particleCount * 3)
    const velocities = new Float32Array(this.particleCount * 3)
    const colors = new Float32Array(this.particleCount * 3)
    const lifetimes = new Float32Array(this.particleCount)

    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    this.geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3))
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    this.geometry.setAttribute('lifetime', new THREE.BufferAttribute(lifetimes, 1))

    const material = new THREE.PointsMaterial({
      size: 0.05,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    })

    this.particles = new THREE.Points(this.geometry, material)
    scene.add(this.particles)
  }

  emitBurst(position: THREE.Vector3, color: THREE.Color, count: number = 50): void {
    // Emit particles from position with random velocities
    // Used for solve completion, move highlights
  }

  emitTrail(position: THREE.Vector3, color: THREE.Color): void {
    // Continuous trail following rotating slice
  }

  update(deltaTime: number): void {
    // Update particle positions based on velocity
    // Fade out based on lifetime
    // Recycle dead particles
  }
}
```

**Use Cases:**
- ✨ Trail particles following rotating slices
- 💥 Burst explosion on solve completion
- ⭐ Ambient sparkles floating around cube

**Complexity:** Medium
**Estimated Time:** 2 days

---

### 2.4 Camera Animations

**File:** `/src/effects/CameraAnimator.ts`

Add smooth camera movements during key moments.

```typescript
class CameraAnimator {
  private camera: THREE.PerspectiveCamera
  private controls: OrbitControls

  async orbitAround(duration: number = 5000): Promise<void> {
    const startAngle = Math.atan2(this.camera.position.z, this.camera.position.x)
    const startTime = performance.now()
    const radius = Math.sqrt(
      this.camera.position.x ** 2 + this.camera.position.z ** 2
    )

    return new Promise(resolve => {
      const animate = (time: number) => {
        const progress = (time - startTime) / duration

        if (progress < 1) {
          const angle = startAngle + progress * Math.PI * 2
          this.camera.position.x = Math.cos(angle) * radius
          this.camera.position.z = Math.sin(angle) * radius
          this.camera.lookAt(0, 0, 0)

          requestAnimationFrame(animate)
        } else {
          resolve()
        }
      }

      requestAnimationFrame(animate)
    })
  }

  async celebrationSpin(): Promise<void> {
    // Fast 720° spin on solve completion
    await this.orbitAround(1000)
  }

  async focusShift(target: THREE.Vector3, duration: number = 1000): Promise<void> {
    // Smooth zoom to specific cubie/face
  }
}
```

**Animations:**
- 🔄 Smooth orbit during solve
- 🎉 Fast spin on solve completion
- 🔍 Focus shift for specific moves

**Complexity:** Low-Medium
**Estimated Time:** 1 day

---

## Phase 3: Advanced Effects & Polish

**Goal:** Make jaws drop
**Duration:** 1 week
**Cool Factor:** 10/10

### 3.1 Post-Processing Pipeline

**File:** `/src/effects/PostProcessing.ts`

Add screen-space effects using Three.js post-processing.

```typescript
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js'
import { FilmPass } from 'three/addons/postprocessing/FilmPass.js'

class PostProcessing {
  private composer: EffectComposer
  private bloomPass: UnrealBloomPass

  setup(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera
  ): void {
    this.composer = new EffectComposer(renderer)

    // 1. Basic render pass
    const renderPass = new RenderPass(scene, camera)
    this.composer.addPass(renderPass)

    // 2. Bloom for glowing edges
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      1.5,   // strength
      0.4,   // radius
      0.85   // threshold
    )
    this.composer.addPass(this.bloomPass)

    // 3. Anti-aliasing
    const smaaPass = new SMAAPass(window.innerWidth, window.innerHeight)
    this.composer.addPass(smaaPass)

    // 4. Optional film grain
    const filmPass = new FilmPass(0.15, 0.025, 648, false)
    this.composer.addPass(filmPass)
  }

  setBloomIntensity(intensity: number): void {
    this.bloomPass.strength = intensity
  }

  render(): void {
    this.composer.render()
  }
}
```

**Available Effects:**
- ✨ **UnrealBloomPass** - Glowing edges and highlights
- 🎯 **OutlinePass** - Highlight active slices
- 📷 **BokehPass** - Depth of field blur
- ⚡ **GlitchPass** - Occasional glitch effect
- 🎞️ **FilmPass** - Vintage film grain
- 🌈 **ChromaticAberrationPass** - Color separation
- 🌑 **SSAOPass** - Ambient occlusion for depth

**Complexity:** Low (using built-in passes)
**Estimated Time:** 1 day

---

### 3.2 Advanced Particle Effects

**File:** `/src/effects/AdvancedParticles.ts`

Specialized particle effects for different events.

```typescript
class SliceTrail {
  // Leave colored particle trail behind rotating slice
  // Match sticker colors of moving cubies
  // Fade out over 500ms

  emit(cubies: THREE.Mesh[], axis: string): void {
    cubies.forEach(cubie => {
      // Get face colors
      // Emit particles along rotation path
      // Use cubie velocity for particle direction
    })
  }
}

class SolveExplosion {
  // Celebratory explosion on solve completion

  trigger(): void {
    // Emit 500+ particles from cube center
    // Rainbow colors or theme colors
    // Burst outward with gravity
    // Fade and shrink over 2 seconds
  }
}

class AmbientParticles {
  // Subtle background sparkles

  update(deltaTime: number): void {
    // Constantly emit small sparkles
    // Slow drift around cube
    // Very low density (10-20 particles)
    // Add "magic" feeling
  }
}

class GPUParticleSystem {
  // High-performance particle system using custom shaders
  // Can handle 10,000+ particles at 60fps

  constructor(scene: THREE.Scene, count: number = 10000) {
    // Use ShaderMaterial for GPU-computed particles
    // Position/velocity updates in vertex shader
    // Color/fade in fragment shader
  }
}
```

**Complexity:** Medium-High
**Estimated Time:** 2-3 days

---

### 3.3 Dynamic Color Themes

**File:** `/src/themes/ThemeManager.ts`

Multiple color schemes for different moods.

```typescript
interface Theme {
  name: string
  stickers: {
    R: number  // Right
    L: number  // Left
    U: number  // Up
    D: number  // Down
    F: number  // Front
    B: number  // Back
  }
  base: number                    // Black faces
  background: THREE.Color         // Scene background
  bloomIntensity: number          // Post-processing
  particleColors: THREE.Color[]   // Particle palette
  lightColors: number[]           // Rim light colors
}

class ThemeManager {
  private themes: Map<string, Theme>
  private currentTheme: Theme

  constructor() {
    this.themes = new Map([
      ['classic', CLASSIC_THEME],
      ['neon', NEON_THEME],
      ['cyberpunk', CYBERPUNK_THEME],
      ['pastel', PASTEL_THEME],
      ['monochrome', MONOCHROME_THEME],
      ['fire', FIRE_THEME],
      ['ice', ICE_THEME],
      ['galaxy', GALAXY_THEME],
      ['matrix', MATRIX_THEME],
      ['sunset', SUNSET_THEME]
    ])
  }

  applyTheme(themeName: string, cube: RubiksCube): void {
    const theme = this.themes.get(themeName)
    if (!theme) return

    // Update all cubie materials
    cube.updateColors(theme.stickers, theme.base)

    // Update scene background
    scene.background = theme.background

    // Update lighting colors
    this.updateLights(theme.lightColors)

    // Update particle colors
    this.updateParticles(theme.particleColors)

    // Update bloom intensity
    postProcessing.setBloomIntensity(theme.bloomIntensity)

    this.currentTheme = theme
  }

  async transitionToTheme(themeName: string, duration: number = 2000): Promise<void> {
    // Smooth color interpolation between themes
  }

  randomTheme(): void {
    const themeNames = Array.from(this.themes.keys())
    const randomName = themeNames[Math.floor(Math.random() * themeNames.length)]
    this.applyTheme(randomName, this.cube)
  }
}
```

**Theme Examples:**

| Theme | Description | Colors |
|-------|-------------|--------|
| **Classic** | Standard Rubik's colors | R/O/W/Y/G/B |
| **Neon** | Bright glowing colors | High saturation, high bloom |
| **Cyberpunk** | Purple/cyan/magenta | Dark background, high contrast |
| **Pastel** | Soft muted colors | Light background, subtle |
| **Monochrome** | Grayscale with accent | Black/white/single color |
| **Fire** | Red/orange/yellow | Warm gradient |
| **Ice** | Blue/cyan/white | Cool gradient |
| **Galaxy** | Deep purples with stars | Sparkle particles |
| **Matrix** | Green on black | Digital aesthetic |
| **Sunset** | Orange/pink/purple | Warm romantic |

**Complexity:** Medium
**Estimated Time:** 2 days

---

### 3.4 Celebration Sequence

**File:** `/src/effects/CelebrationController.ts`

Epic multi-part celebration when cube is solved.

```typescript
class CelebrationController {
  async celebrate(): Promise<void> {
    // 1. Brief pause (cube freezes in solved state)
    await this.pause(500)

    // 2. Particle explosion from center
    this.particles.solveExplosion()

    // 3. Camera celebration spin (720° in 1 second)
    await this.camera.celebrationSpin()

    // 4. Bloom intensity pulse (1.5 → 3.0 → 1.5)
    await this.bloomPulse(1000)

    // 5. All cubies briefly glow
    await this.cubeGlowPulse()

    // 6. Random theme change (30% chance)
    if (Math.random() > 0.7) {
      await this.themes.randomTheme()
    }

    // 7. Return to normal
    await this.pause(1000)
  }

  private async bloomPulse(duration: number): Promise<void> {
    const startIntensity = 1.5
    const peakIntensity = 3.0
    const startTime = performance.now()

    return new Promise(resolve => {
      const animate = (time: number) => {
        const progress = (time - startTime) / duration

        if (progress < 1) {
          // Ease in-out sine wave
          const intensity = startIntensity +
            Math.sin(progress * Math.PI) * (peakIntensity - startIntensity)

          this.postProcessing.setBloomIntensity(intensity)
          requestAnimationFrame(animate)
        } else {
          this.postProcessing.setBloomIntensity(startIntensity)
          resolve()
        }
      }

      requestAnimationFrame(animate)
    })
  }

  private async cubeGlowPulse(): Promise<void> {
    // Temporarily increase emissive on all cubies
    // Pulse over 800ms
  }
}
```

**Sequence Timeline:**
1. **0ms:** Freeze cube
2. **500ms:** Particle explosion starts
3. **500ms:** Camera spin starts (1000ms duration)
4. **500ms:** Bloom pulse starts (1000ms duration)
5. **1500ms:** Camera spin ends
6. **1500ms:** Bloom pulse ends
7. **1500ms:** Cube glow pulse (800ms)
8. **2300ms:** Optional theme change
9. **3300ms:** End celebration

**Complexity:** Medium
**Estimated Time:** 1 day

---

### 3.5 Slice Highlight Effect

**File:** `/src/entities.ts` (modify)

Visual feedback when slices rotate.

```typescript
class RubiksCube extends THREE.Group {
  async rotateSlice(
    axis: 'x' | 'y' | 'z',
    index: number,
    direction: number,
    duration: number = 300
  ): Promise<void> {
    const activeCubies = this.getCubiesInSlice(axis, index)

    // BEFORE rotation: Highlight slice
    this.highlightSlice(activeCubies)

    // DURING rotation: Emit trail particles
    const trailInterval = setInterval(() => {
      this.particles.emitTrail(activeCubies, this.getSliceColor(activeCubies))
    }, 50)

    // Execute rotation
    await this.performRotation(axis, index, direction, duration)

    // AFTER rotation: Cleanup
    clearInterval(trailInterval)
    this.unhighlightSlice(activeCubies)
  }

  private highlightSlice(cubies: THREE.Mesh[]): void {
    cubies.forEach(cubie => {
      // Increase emissive intensity
      cubie.material.forEach(mat => {
        if (mat instanceof THREE.MeshStandardMaterial) {
          mat.emissive.setHex(0x333333)
          mat.emissiveIntensity = 0.5
        }
      })
    })
  }

  private unhighlightSlice(cubies: THREE.Mesh[]): void {
    cubies.forEach(cubie => {
      cubie.material.forEach(mat => {
        if (mat instanceof THREE.MeshStandardMaterial) {
          mat.emissive.setHex(0x000000)
          mat.emissiveIntensity = 0
        }
      })
    })
  }
}
```

**Complexity:** Low-Medium
**Estimated Time:** 1 day

---

## Phase 4: Integration & Optimization

**Goal:** Production-ready for MarkSite
**Duration:** 1 week
**Cool Factor:** 7/10

### 4.1 Performance Manager

**File:** `/src/core/PerformanceManager.ts`

Auto-adjust quality based on FPS and viewport visibility.

```typescript
interface PerformanceSettings {
  particleCount: number
  enableBloom: boolean
  shadowQuality: number
  pixelRatio: number
  targetFPS: number
}

class PerformanceManager {
  private qualityLevel: 'low' | 'medium' | 'high' = 'high'
  private isInViewport: boolean = true
  private fps: number = 60
  private fpsHistory: number[] = []

  constructor(private canvas: HTMLCanvasElement) {
    this.setupIntersectionObserver()
    this.setupFPSMonitor()
  }

  private setupIntersectionObserver(): void {
    const observer = new IntersectionObserver((entries) => {
      this.isInViewport = entries[0].isIntersecting
      this.adjustQuality()
    }, {
      threshold: 0.1
    })

    observer.observe(this.canvas)
  }

  private setupFPSMonitor(): void {
    let lastTime = performance.now()

    const measureFPS = (time: number) => {
      const delta = time - lastTime
      const currentFPS = 1000 / delta

      this.fpsHistory.push(currentFPS)
      if (this.fpsHistory.length > 60) {
        this.fpsHistory.shift()
      }

      // Calculate average FPS
      this.fps = this.fpsHistory.reduce((a, b) => a + b, 0) / this.fpsHistory.length

      // Auto-adjust quality if FPS drops
      if (this.fps < 30 && this.qualityLevel !== 'low') {
        this.reduceQuality()
      }

      lastTime = time
      requestAnimationFrame(measureFPS)
    }

    requestAnimationFrame(measureFPS)
  }

  private adjustQuality(): void {
    if (!this.isInViewport) {
      // Out of viewport: minimal rendering
      this.applySettings({
        particleCount: 0,
        enableBloom: false,
        shadowQuality: 512,
        pixelRatio: 0.5,
        targetFPS: 15
      })
    } else {
      // In viewport: full quality
      this.applySettings(this.getQualitySettings())
    }
  }

  private reduceQuality(): void {
    if (this.qualityLevel === 'high') {
      this.qualityLevel = 'medium'
    } else if (this.qualityLevel === 'medium') {
      this.qualityLevel = 'low'
    }

    this.adjustQuality()
  }

  getQualitySettings(): PerformanceSettings {
    switch (this.qualityLevel) {
      case 'high':
        return {
          particleCount: 1000,
          enableBloom: true,
          shadowQuality: 2048,
          pixelRatio: Math.min(window.devicePixelRatio, 2),
          targetFPS: 60
        }

      case 'medium':
        return {
          particleCount: 300,
          enableBloom: true,
          shadowQuality: 1024,
          pixelRatio: Math.min(window.devicePixelRatio, 1.5),
          targetFPS: 60
        }

      case 'low':
        return {
          particleCount: 100,
          enableBloom: false,
          shadowQuality: 512,
          pixelRatio: 1,
          targetFPS: 30
        }
    }
  }
}
```

**Optimizations:**
- 📊 FPS monitoring with automatic quality reduction
- 👁️ Intersection Observer for viewport detection
- 🎯 Adaptive particle counts
- 📐 Dynamic resolution scaling
- ⚡ Throttled updates when not visible

**Complexity:** Medium-High
**Estimated Time:** 2 days

---

### 4.2 Configuration System

**File:** `/src/core/RubixConfig.ts`

User-friendly configuration API.

```typescript
interface RubixConfig {
  // Container
  containerElement: HTMLElement | string

  // Auto-solver
  autoSolve: boolean
  scrambleMoves: number
  solveSpeed: 'slow' | 'medium' | 'fast' | 'instant'

  // Visual effects
  theme: string
  enableParticles: boolean
  enableBloom: boolean
  enableTrails: boolean
  bloomIntensity: number

  // Performance
  quality: 'low' | 'medium' | 'high' | 'auto'
  targetFPS: number

  // Camera
  autoRotate: boolean
  autoRotateSpeed: number

  // Integration
  backgroundMode: boolean
  responsive: boolean

  // Callbacks
  onScrambleStart?: () => void
  onSolveStart?: () => void
  onSolveComplete?: () => void
  onThemeChange?: (theme: string) => void
}

const DEFAULT_CONFIG: RubixConfig = {
  containerElement: 'body',
  autoSolve: true,
  scrambleMoves: 25,
  solveSpeed: 'medium',
  theme: 'classic',
  enableParticles: true,
  enableBloom: true,
  enableTrails: true,
  bloomIntensity: 1.5,
  quality: 'auto',
  targetFPS: 60,
  autoRotate: false,
  autoRotateSpeed: 0.5,
  backgroundMode: false,
  responsive: true
}

class RubixVisualizer {
  private config: RubixConfig

  constructor(userConfig: Partial<RubixConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...userConfig }
    this.init()
  }

  // Public API
  start(): void {
    this.autoSolver.start()
  }

  stop(): void {
    this.autoSolver.stop()
  }

  setTheme(name: string): void {
    this.themeManager.applyTheme(name)
    this.config.onThemeChange?.(name)
  }

  setQuality(level: 'low' | 'medium' | 'high'): void {
    this.performanceManager.setQuality(level)
  }

  resize(width: number, height: number): void {
    this.renderer.setSize(width, height)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }
}
```

**Usage Example:**
```typescript
const rubix = new RubixVisualizer({
  containerElement: '#hero-section',
  theme: 'neon',
  solveSpeed: 'fast',
  quality: 'high',
  onSolveComplete: () => console.log('Solved!')
})

rubix.start()
```

**Complexity:** Low
**Estimated Time:** 1 day

---

### 4.3 Responsive & Mobile Support

**File:** `/src/core/ResponsiveController.ts`

Ensure great experience across all devices.

```typescript
class ResponsiveController {
  private isMobile: boolean
  private isTouch: boolean
  private orientation: 'portrait' | 'landscape'

  constructor(
    private camera: THREE.PerspectiveCamera,
    private renderer: THREE.WebGLRenderer,
    private controls: OrbitControls,
    private config: RubixConfig
  ) {
    this.isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
    this.isTouch = 'ontouchstart' in window
    this.orientation = window.innerWidth > window.innerHeight ? 'landscape' : 'portrait'

    this.setupResponsive()
  }

  private setupResponsive(): void {
    // Mobile optimizations
    if (this.isMobile) {
      // Wider FOV for smaller screens
      this.camera.fov = 60
      this.camera.updateProjectionMatrix()

      // Reduced quality
      this.config.quality = 'medium'
      this.config.enableBloom = false
      this.config.particleCount = 100
    }

    // Touch controls
    if (this.isTouch) {
      this.controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN
      }
    }

    // Resize handling
    window.addEventListener('resize', this.onResize.bind(this))
    window.addEventListener('orientationchange', this.onOrientationChange.bind(this))
  }

  private onResize(): void {
    const width = window.innerWidth
    const height = window.innerHeight

    this.renderer.setSize(width, height)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()

    // Update post-processing
    if (this.composer) {
      this.composer.setSize(width, height)
    }
  }

  private onOrientationChange(): void {
    const newOrientation = window.innerWidth > window.innerHeight ? 'landscape' : 'portrait'

    if (newOrientation !== this.orientation) {
      this.orientation = newOrientation

      // Adjust camera position for orientation
      if (this.orientation === 'portrait') {
        this.camera.position.z *= 1.3  // Move camera back in portrait
      } else {
        this.camera.position.z /= 1.3
      }

      this.camera.updateProjectionMatrix()
    }
  }
}
```

**Mobile Optimizations:**
- 📱 Reduced particle count (1000 → 100)
- 💡 Disabled bloom on low-end devices
- 📐 Lower pixel ratio (0.75x)
- 🎨 Simplified materials (no iridescence)
- 👆 Touch-friendly controls
- 🔄 Orientation change handling

**Complexity:** Low-Medium
**Estimated Time:** 1 day

---

### 4.4 Build System & Packaging

**Files:**
- `package.json`
- `tsconfig.json`
- `esbuild.config.js`

**Setup Build Tools:**

```json
// package.json
{
  "name": "rubix-visualizer",
  "version": "1.0.0",
  "type": "module",
  "description": "Auto-solving 3D Rubik's Cube with stunning visual effects",
  "main": "dist/rubix-embed.js",
  "types": "dist/rubix-embed.d.ts",
  "scripts": {
    "dev": "python -m http.server 8000",
    "build": "npm run build:js && npm run build:types",
    "build:js": "esbuild src/main.ts --bundle --format=esm --outfile=dist/rubix-embed.js --minify",
    "build:types": "tsc --declaration --emitDeclarationOnly --outDir dist",
    "watch": "esbuild src/main.ts --bundle --format=esm --outfile=dist/rubix-embed.js --watch"
  },
  "devDependencies": {
    "esbuild": "^0.19.0",
    "typescript": "^5.0.0"
  },
  "keywords": ["rubiks-cube", "three.js", "webgl", "visualization", "3d"],
  "author": "Your Name",
  "license": "MIT"
}
```

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ES2020",
    "lib": ["ES2020", "DOM"],
    "declaration": true,
    "declarationMap": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "moduleResolution": "node",
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

**Distribution Files:**
- `dist/rubix-embed.js` - Bundled JavaScript
- `dist/rubix-embed.d.ts` - TypeScript definitions
- `dist/rubix-embed.min.js` - Minified version

**Complexity:** Low (optional)
**Estimated Time:** 0.5 days

---

## Quick Win Alternative

**Goal:** Get something stunning working in 2-3 days
**Effort:** 20% for 70% of wow factor

### Day 1: Core Auto-Solve + Bloom
- ⚡ Use `cube.js` library for instant solver (no custom implementation)
- ⚡ Add simple auto-loop (scramble → solve → pause → repeat)
- ⚡ Add UnrealBloomPass for glow effect
- **Result:** Self-solving cube with beautiful bloom

### Day 2: Lighting + Particles
- ⚡ Add 3-4 colored point lights rotating around cube
- ⚡ Upgrade materials to MeshPhysicalMaterial (glossy)
- ⚡ Add basic particle burst on solve completion
- **Result:** Colorful lighting and celebration effect

### Day 3: Polish + Integration
- ⚡ Add 2-3 color themes (Neon, Cyberpunk, Classic)
- ⚡ Mobile optimizations (quality detection)
- ⚡ Create simple embed code for MarkSite
- **Result:** Production-ready visual centerpiece

**Total Files to Create:** ~5-7
**Total Code:** ~500-800 lines
**Impact:** High visual appeal with minimal complexity

---

## Implementation Timeline

### Full Implementation (4 weeks)

**Week 1: Core Functionality**
- [ ] Day 1-2: CubeState tracking system
- [ ] Day 3-4: LayerSolver implementation
- [ ] Day 5: AutoSolver controller + move queue
- [ ] Day 6-7: Testing & debugging

**Week 2: Basic Visual Effects**
- [ ] Day 1-2: Enhanced lighting system
- [ ] Day 3: Material upgrades (glossy, iridescent)
- [ ] Day 4-5: Basic particle system
- [ ] Day 6-7: Camera animations

**Week 3: Advanced Effects**
- [ ] Day 1-2: Post-processing pipeline
- [ ] Day 3-4: Advanced particles (trails, explosions)
- [ ] Day 5: Theme system
- [ ] Day 6-7: Celebration effects

**Week 4: Polish & Integration**
- [ ] Day 1-2: Performance optimization
- [ ] Day 3: Mobile/responsive support
- [ ] Day 4-5: Configuration system
- [ ] Day 6-7: Build system & MarkSite integration

---

## Cool Factor Analysis

| Feature | Cool Factor | Effort | Priority | Impact/Effort |
|---------|-------------|--------|----------|---------------|
| **Auto-solving** | 7/10 | High | MUST | 1.4 |
| **Bloom glow** | 9/10 | Low | MUST | **9.0** |
| **Particle burst** | 8/10 | Medium | MUST | 4.0 |
| **Theme system** | 8/10 | Medium | SHOULD | 4.0 |
| **Colored lights** | 7/10 | Low | SHOULD | **7.0** |
| **Iridescent materials** | 9/10 | Medium | SHOULD | 4.5 |
| **Trail particles** | 8/10 | Medium | COULD | 4.0 |
| **Camera celebration** | 7/10 | Low | COULD | **7.0** |
| **GPU particles** | 9/10 | High | NICE | 1.8 |
| **Custom shaders** | 10/10 | High | NICE | 2.0 |
| **Performance mgmt** | 5/10 | High | MUST | 1.0 |
| **Mobile support** | 6/10 | Medium | MUST | 3.0 |

**Priority Guide:**
- **MUST:** Critical for baseline functionality
- **SHOULD:** High impact, reasonable effort
- **COULD:** Nice enhancements if time allows
- **NICE:** Advanced features, high complexity

---

## MarkSite Integration

### Scenario 1: Hero Section

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Your Name - Portfolio</title>
  <style>
    .hero {
      position: relative;
      width: 100%;
      height: 100vh;
      overflow: hidden;
    }

    .rubix-hero {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 0;
    }

    .hero-content {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: white;
      text-shadow: 0 2px 10px rgba(0,0,0,0.8);
    }

    h1 {
      font-size: 4rem;
      margin: 0;
    }

    p {
      font-size: 1.5rem;
      margin: 1rem 0;
    }
  </style>
</head>
<body>
  <section class="hero">
    <div id="rubix-hero" class="rubix-hero"></div>
    <div class="hero-content">
      <h1>Your Name</h1>
      <p>Developer • Designer • Problem Solver</p>
    </div>
  </section>

  <script type="module">
    import { RubixVisualizer } from './rubix/dist/rubix-embed.js'

    const rubix = new RubixVisualizer({
      containerElement: '#rubix-hero',
      theme: 'neon',
      solveSpeed: 'medium',
      quality: 'auto',
      autoRotate: true,
      autoRotateSpeed: 0.3
    })

    rubix.start()
  </script>
</body>
</html>
```

---

### Scenario 2: Full-Page Background

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <style>
    .rubix-background {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      z-index: -1;
      pointer-events: none;
    }

    .content {
      position: relative;
      z-index: 1;
      padding: 2rem;
      color: white;
    }
  </style>
</head>
<body>
  <div id="rubix-bg" class="rubix-background"></div>

  <main class="content">
    <h1>Welcome to My Portfolio</h1>
    <!-- Your content here -->
  </main>

  <script type="module">
    import { RubixVisualizer } from './rubix/dist/rubix-embed.js'

    const rubix = new RubixVisualizer({
      containerElement: '#rubix-bg',
      backgroundMode: true,
      theme: 'cyberpunk',
      solveSpeed: 'slow',
      quality: 'high'
    })

    rubix.start()
  </script>
</body>
</html>
```

---

### Scenario 3: Section Divider

```html
<section class="about">
  <h2>About Me</h2>
  <p>I'm a developer who loves solving complex problems...</p>
</section>

<div class="rubix-divider" style="height: 400px; margin: 4rem 0;">
  <div id="rubix-section"></div>
</div>

<section class="projects">
  <h2>Projects</h2>
  <!-- Projects here -->
</section>

<script type="module">
  import { RubixVisualizer } from './rubix/dist/rubix-embed.js'

  const rubix = new RubixVisualizer({
    containerElement: '#rubix-section',
    theme: 'sunset',
    solveSpeed: 'fast',
    quality: 'medium'
  })

  rubix.start()
</script>
```

---

## File Structure

```
/home/user/rubix/
├── src/
│   ├── main.ts                          [MODIFY - entry point]
│   ├── game.ts                          [MODIFY - add effects managers]
│   ├── entities.ts                      [MODIFY - add effects hooks]
│   ├── utils.ts                         [existing]
│   │
│   ├── solver/
│   │   ├── CubeState.ts                [NEW - state tracking]
│   │   ├── LayerSolver.ts              [NEW - solving algorithm]
│   │   └── Move.ts                     [NEW - move notation]
│   │
│   ├── effects/
│   │   ├── LightingManager.ts          [NEW - dynamic lighting]
│   │   ├── ParticleSystem.ts           [NEW - basic particles]
│   │   ├── AdvancedParticles.ts        [NEW - trails, explosions]
│   │   ├── PostProcessing.ts           [NEW - bloom, effects]
│   │   ├── CameraAnimator.ts           [NEW - camera movements]
│   │   └── CelebrationController.ts    [NEW - solve celebration]
│   │
│   ├── materials/
│   │   └── CubeMaterials.ts            [NEW - enhanced materials]
│   │
│   ├── themes/
│   │   ├── ThemeManager.ts             [NEW - theme switching]
│   │   └── themes.ts                   [NEW - theme definitions]
│   │
│   ├── core/
│   │   ├── AutoSolver.ts               [NEW - main auto-solve loop]
│   │   ├── RubixConfig.ts              [NEW - configuration API]
│   │   ├── PerformanceManager.ts       [NEW - quality management]
│   │   └── ResponsiveController.ts     [NEW - mobile support]
│   │
│   └── styles/
│       └── index.css                   [MODIFY - responsive styles]
│
├── dist/                               [NEW - build output]
│   ├── rubix-embed.js
│   ├── rubix-embed.min.js
│   └── rubix-embed.d.ts
│
├── examples/                           [NEW - integration examples]
│   ├── basic.html
│   ├── hero-section.html
│   ├── background.html
│   └── section-divider.html
│
├── index.html                          [MODIFY - dev version]
├── package.json                        [NEW - optional]
├── tsconfig.json                       [NEW - optional]
├── CLAUDE.md                           [existing]
├── README.md                           [UPDATE - usage docs]
└── VISUAL_EFFECTS_PLAN.md              [THIS FILE]
```

---

## Dependencies

**Required:** None! Everything uses Three.js addons available via CDN.

**Optional:**
- **cube.js** - Optimal Rubik's Cube solver library (if you want <20 move solutions)
- **esbuild** - Fast bundler for creating distributable package
- **vite** - Development server with hot module replacement (quality of life)

---

## Next Steps

1. **Choose your implementation approach:**
   - 🚀 Quick Win (2-3 days) - Get something impressive fast
   - 🎯 Full Implementation (4 weeks) - Complete feature set
   - 🔀 Hybrid (2 weeks) - Core features + selected effects

2. **Phase 1 is the foundation** - Start with auto-solve functionality

3. **Add effects incrementally** - Each phase builds on the previous

4. **Test early on MarkSite** - Ensure integration works smoothly

5. **Iterate based on performance** - Scale back effects if needed

---

## Notes

- All estimated times assume solo development
- Cool factors are subjective but based on visual impact
- Performance targets: 60fps on desktop, 30fps on mobile
- Mobile optimization is critical for real-world usage
- Theme system allows easy customization for different contexts

---

**Created:** 2025-11-20
**Author:** Claude Code
**Status:** Ready for implementation 🚀
