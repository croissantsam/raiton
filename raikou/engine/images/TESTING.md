# Testing — raikou.images

Inline tests in `image_tests.blood`: padded base64 decoding, 2x2 RGBA
PNG data URI decode with alpha pixel checks and out-of-bounds
transparency, 1x1 RGB PNG decode with opaque alpha, invalid base64 /
wrong MIME / zero-size rejection, solid image packing. Paint-side
image draw coverage is in `engine/paint/paint_tests.blood`.
