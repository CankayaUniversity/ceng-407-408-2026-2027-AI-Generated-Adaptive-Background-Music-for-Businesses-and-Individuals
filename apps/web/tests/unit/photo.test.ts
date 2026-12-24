import { expect, test } from 'vitest'

import { fitPhotoSize } from '../../src/lib/photo'

test.each([
  [4000, 3000, 1280, 960],
  [3000, 4000, 960, 1280],
  [640, 480, 640, 480],
])('fits a photo of %i by %i', (width, height, fittedWidth, fittedHeight) => {
  expect(fitPhotoSize(width, height)).toEqual({ width: fittedWidth, height: fittedHeight })
})
