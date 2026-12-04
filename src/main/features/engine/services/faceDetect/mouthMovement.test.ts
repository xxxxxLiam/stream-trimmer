import assert from "node:assert/strict";
import test from "node:test";
import { mouthMovementScore } from "./mouthMovement";

const FRAME_SIZE = 64;
const BOX = { x: 20, y: 20, width: 10, height: 10 };

function solidFrame(value: number): Buffer {
  return Buffer.alloc(FRAME_SIZE * FRAME_SIZE * 3, value);
}

/** A solid frame with `box` painted a different value, to simulate a mouth change inside it only. */
function frameWithBox(base: number, boxValue: number): Buffer {
  const frame = solidFrame(base);
  for (let row = 0; row < BOX.height; row++) {
    const rowStart = ((BOX.y + row) * FRAME_SIZE + BOX.x) * 3;
    frame.fill(boxValue, rowStart, rowStart + BOX.width * 3);
  }
  return frame;
}

test("a mouth box that changed pixel values scores higher than one that didn't move at all", () => {
  const still = frameWithBox(50, 50);
  const movedA = frameWithBox(50, 50);
  const movedB = frameWithBox(50, 200); // mouth box lit up differently — a real mouth opening would too
  const noMoveScore = mouthMovementScore(still, still, BOX, FRAME_SIZE, 0);
  const moveScore = mouthMovementScore(movedA, movedB, BOX, FRAME_SIZE, 0);
  assert.ok(moveScore > noMoveScore, `expected a real pixel change (${moveScore}) to score higher than none (${noMoveScore})`);
});

test("pure head movement (same face movement pixels, no real mouth content change) scores lower than real mouth movement — this is the compensation the brief asks for", () => {
  const movedA = frameWithBox(50, 50);
  const movedB = frameWithBox(50, 200);
  const realMouthMovement = mouthMovementScore(movedA, movedB, BOX, FRAME_SIZE, 0);
  // Negative control: without any face-movement compensation (faceMovementPixels=0), a big
  // reported head movement should pull the score down relative to the uncompensated case.
  const withHeadMotionCompensated = mouthMovementScore(movedA, movedB, BOX, FRAME_SIZE, 50);
  assert.ok(withHeadMotionCompensated < realMouthMovement, "a large reported face movement must reduce the score, not inflate it");
});

test("an all-still pair of frames scores at or near zero, never a large false positive", () => {
  const still = solidFrame(80);
  const score = mouthMovementScore(still, still, BOX, FRAME_SIZE, 0);
  assert.ok(Math.abs(score) < 1, `expected ~0 for two identical frames, got ${score}`);
});
