# images — raiton.images

Minimal image decoding subset promoted in M3 slice 131: RGBA8 image
storage plus PNG decoding (8-bit non-interlaced color types 0, 2, 3, 4
and 6; palette `PLTE`/`tRNS`; zlib/DEFLATE inflater with
stored/fixed/dynamic blocks; base64 `data:image/png;base64,...` URIs)
and 24/32-bit uncompressed BMP (`data:image/bmp;base64,...`) with
4096 px side and 16 MiB pixel limits (slice 140 adds palette PNG and
BMP).

Split: `image.blood` (Image storage, base64/data URI, PNG chunk/filter
decode) and `png.blood` (zlib + DEFLATE), keeping both files under the
500-line target. Tests: `image_tests.blood`.

Still planned for M6: JPEG/WebP/AVIF/GIF, sub-8-bit and interlaced PNG,
animations, compressed BMP variants, full network image loading, and
compositor integration.
Contract: [CONTRACT.md](CONTRACT.md).

Slice 145 adds Adam7 interlaced PNG (`png_interlace.blood`) and GIF first-frame decoding (`gif.blood`), including GIF data URIs.

Slice 151 adds `svg.blood`: minimal SVG image decoder (root size/viewBox and filled `<rect>`, named/#rgb/#rrggbb colors); `decode_data_uri` accepts `data:image/svg+xml;base64,`.

Slice 182 adds `style="fill/stroke/stroke-width"` and `rgb()` color
parsing, `decode_svg_uri_size` for omitted root dimensions, and
`svg_par_none` (base64 fragment-aware `preserveAspectRatio: none`
query) used by paint viewport sizing.
