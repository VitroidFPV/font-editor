interface OverflowPixel {
	x: number
	y: number
	value: number
}

export interface CharacterPixels {
	pixels: number[][]
	overflow?: OverflowPixel[]
}

export function copyCharacterPixels(
	character: CharacterPixels
): CharacterPixels {
	return {
		pixels: character.pixels.map((row) => [...row]),
		overflow: character.overflow?.map((pixel) => ({ ...pixel })) ?? []
	}
}

function transformPixels(
	character: CharacterPixels,
	position: (x: number, y: number) => { x: number; y: number }
): CharacterPixels {
	const height = character.pixels.length
	const width = character.pixels[0]?.length ?? 0
	const pixels = Array.from({ length: height }, () =>
		Array<number>(width).fill(1)
	)
	const overflow: OverflowPixel[] = []
	const place = (x: number, y: number, value: number) => {
		if (value === 1) return
		const target = position(x, y)
		if (
			target.x >= 0 &&
			target.x < width &&
			target.y >= 0 &&
			target.y < height
		) {
			pixels[target.y]![target.x] = value
		} else {
			overflow.push({ ...target, value })
		}
	}
	character.pixels.forEach((row, y) =>
		row.forEach((value, x) => place(x, y, value))
	)
	character.overflow?.forEach(({ x, y, value }) => place(x, y, value))
	return { pixels, overflow }
}

export function shiftPixels(
	character: CharacterPixels,
	dx: number,
	dy: number
) {
	return transformPixels(character, (x, y) => ({ x: x + dx, y: y + dy }))
}

export function rotatePixels(character: CharacterPixels, clockwise: boolean) {
	const centerX = ((character.pixels[0]?.length ?? 0) - 1) / 2
	const centerY = (character.pixels.length - 1) / 2
	return transformPixels(character, (x, y) => ({
		x: Math.round(centerX + (clockwise ? centerY - y : y - centerY)),
		y: Math.round(centerY + (clockwise ? x - centerX : centerX - x))
	}))
}
