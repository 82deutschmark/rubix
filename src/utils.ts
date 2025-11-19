
import * as THREE from 'three';

export const COLORS = {
  bg: 0x202020,
  cubeBase: 0x000000,
  R: 0xb90000, // Right - Red
  L: 0xff5900, // Left - Orange
  U: 0xffffff, // Up - White
  D: 0xffd500, // Down - Yellow
  F: 0x009b48, // Front - Green
  B: 0x0045ad, // Back - Blue
};

export enum Side {
  Right = 0,
  Left = 1,
  Up = 2,
  Down = 3,
  Front = 4,
  Back = 5,
}

// Easing function for smooth animations
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function getMousePosition(event: MouseEvent | TouchEvent, domElement: HTMLElement) {
  let clientX = 0;
  let clientY = 0;

  if ((event as TouchEvent).changedTouches) {
    clientX = (event as TouchEvent).changedTouches[0].clientX;
    clientY = (event as TouchEvent).changedTouches[0].clientY;
  } else {
    clientX = (event as MouseEvent).clientX;
    clientY = (event as MouseEvent).clientY;
  }

  const rect = domElement.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * 2 - 1,
    y: -((clientY - rect.top) / rect.height) * 2 + 1,
    clientX,
    clientY
  };
}
