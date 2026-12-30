# Contract — raikou.images

Status: IMPLEMENTED (minimal subset). Milestone: M3 slice 131 (full
M6 format support remains planned). Specs: PNG 1.2 subset; RFC 1950
zlib; RFC 1951 DEFLATE; base64 data URIs.

- Responsibility: decode image data into validated RGBA8 images with
  dimension/pixel limits.
- Inputs/outputs: `Image { width, height, pixels }` with `width`,
  `height`, `pixel(x, y) -> u32` packed `0xRRGGBBAA`; constructors
  `Image.solid`, `Image.from_rgba`; decoders `decode_png(Vec<u8>)`,
  `decode_base64(str) -> Vec<u8>`, `decode_data_uri(str)`.
- Errors: `ImageError { InvalidData, Unsupported, TooLarge,
  DecodeFailed }` internally; public decoders return `Option<Image>`
  (None on malformed/unsupported/oversized input).
- Limits: max side 4096 px, max pixels 16,777,216 (16 MiB RGBA);
  PNG depth 8 only; color types 0 (gray), 2 (RGB), 3 (palette with
  `PLTE`/`tRNS`), 4 (gray+alpha), 6 (RGBA); no interlace, no animation;
  data URI prefixes `data:image/png;base64,` and
  `data:image/bmp;base64,`; BMP uncompressed 24/32-bit (bottom-up or
  top-down) only; no JPEG/WebP/AVIF/GIF.
- Ownership/lifetimes: decoded image owns its pixel vector; input
  bytes are borrowed/copied; no global state.
- Effects: none (pure). Dependencies: raikou core/std bytes/text only.
- Required tests: `image_tests.blood` (base64 padding, RGBA/RGB PNG
  data URI pixels, invalid input and bounds).

Slice 151: `decode_svg(str) -> Option<Image>` decodes minimal SVG images; `decode_data_uri` also handles `data:image/svg+xml;base64,`. Limits: only filled `<rect>` shapes, no gradients/transforms/paths.
