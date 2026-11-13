import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import ts from "typescript"

const source = readFileSync(
	new URL("../app/utils/characterTransforms.ts", import.meta.url),
	"utf8"
)
const { outputText } = ts.transpileModule(source, {
	compilerOptions: { module: ts.ModuleKind.ESNext }
})
const { shiftPixels, rotatePixels } = await import(
	`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
)
const pixels = Array.from({ length: 18 }, (_, y) =>
	Array.from({ length: 12 }, (_, x) => (x + y) % 4)
)

test("shifting fully off-canvas and back restores every pixel", () => {
	const shifted = shiftPixels({ pixels }, 12, 18)
	assert.ok(shifted.pixels.flat().every((value) => value === 1))
	assert.deepEqual(shiftPixels(shifted, -12, -18).pixels, pixels)
	assert.deepEqual(
		shiftPixels(shiftPixels({ pixels }, -12, -18), 12, 18).pixels,
		pixels
	)
})

test("inverse rotations and four quarter turns preserve edge pixels", () => {
	const rotated = rotatePixels({ pixels }, true)
	assert.ok(rotated.overflow.length > 0)
	assert.deepEqual(rotatePixels(rotated, false).pixels, pixels)
	let character = { pixels }
	for (let i = 0; i < 4; i++) character = rotatePixels(character, true)
	assert.deepEqual(character.pixels, pixels)
	assert.deepEqual(character.overflow, [])
})

test("mixed shifts and rotations preserve hidden pixels without mutating the source", () => {
	const original = structuredClone(pixels)
	let character = shiftPixels({ pixels }, 7, -11)
	character = rotatePixels(character, false)
	character = rotatePixels(character, true)
	character = shiftPixels(character, -7, 11)
	assert.deepEqual(character.pixels, original)
	assert.deepEqual(pixels, original)
})
