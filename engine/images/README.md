# images — raiton.images

Minimal image decoding subset promoted in M3 slice 131: RGBA8 image
storage plus PNG decoding (8-bit non-interlaced color types 0, 2, 4
and 6; zlib/DEFLATE inflater with stored/fixed/dynamic blocks; base64
`data:image/png;base64,...` URIs) with 4096 px side and 16 MiB pixel
limits.

Split: `image.blood` (Image storage, base64/data URI, PNG chunk/filter
decode) and `png.blood` (zlib + DEFLATE), keeping both files under the
500-line target. Tests: `image_tests.blood`.

Still planned for M6: JPEG/WebP/AVIF, palettes, interlaced PNG,
animations, full network image loading, and compositor integration.
Contract: [CONTRACT.md](CONTRACT.md).
