# First view and sky memory

For [#42](https://github.com/jean-bovet/neuchatel-3d/issues/42), start
linking the measured building programs while places are assembled. Skip
this if the environment is unavailable or the graphics context is lost.
The existing prewarm pass uses the city render target. The renderer still
handles any missing programs on demand.

## Local measurements against e66a8cc

Chromium with ANGLE Metal, production builds on loopback, default view.
Three paired runs in AB, BA, AB order on a shared Mac. Each pair of
visits used a new context with `?shaders=fresh` first to defeat the system
shader cache, then a normal navigation in the same context. The latter
can reuse cached assets and existing normal shaders. Times to
`city-visible` in milliseconds are medians with the full range.

| View | Shaders | Baseline | Earlier linking and sky release |
| --- | --- | ---: | ---: |
| Touch 375 × 812 at 2× | Fresh | 5834 (5522–5835) | 5586 (5455–5610) |
| Touch | Warm | 1863 (1780–1884) | 1746 (1723–1928) |
| Desktop 1440 × 900 | Fresh | 7232 (7171–7398) | 6992 (6908–7294) |
| Desktop | Warm | 1958 (1930–1963) | 1847 (1823–2031) |

Fresh first-draw medians fell from 3890 to 3693 ms on phone and 5294
to 5110 ms on desktop. Other builds and browsers shared the machine
(one-minute load averages 6.9–10.5). Ranges overlap, especially on warm
visits. These small samples suggest a benefit for fresh shaders. Safari
on the affected phones and real network cold starts remain unmeasured.

## Memory

For [#37](https://github.com/jean-bovet/neuchatel-3d/issues/37), the
default memory setting now releases sky pixels after upload. The sun
alignment calculation runs first. The two default sky textures held
2 × 2048 × 1024 × 4 × 2 bytes of decoded arrays. Inspection after upload
showed 32 MiB before and zero after. A third panorama at night can
release another 16 MiB. The GPU keeps the full resolution and precision.
Context recovery uses the existing reload at the saved view.

Scene inventory at rest counts shared attributes once, including instance
matrices and colours. Texture estimates include material maps, uniforms,
environment and ground cover with channel widths and mip levels. They
exclude separate postprocessing buffers, shadows and driver overhead.
These are logical sizes and do not predict process footprint.

| View | Geometry bytes, both builds | Texture bytes, both builds | Programs, both builds |
| --- | ---: | ---: | ---: |
| Touch | 222,074,956 | 169,862,388 | 46 |
| Desktop | 372,843,784 | 423,465,812 | 75 |
