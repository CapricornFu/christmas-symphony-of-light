# Christmas — A Symphony of Light

*May your world be filled with light.*

![A luminous Christmas tree beneath the northern lights, surrounded by festive gifts and a snow-covered mountain landscape.](public/assets/social/christmas-og-image.jpg)

An interactive Christmas experience where light, music, and a winter night come together. Watch a Christmas tree emerge from stardust, discover a landscape illuminated by the aurora, and share a little Christmas magic with the people you love.

**Explore the experience:** [Christmas — A Symphony of Light](https://capricornfu.github.io/christmas-symphony-of-light/)

## The experience

- **A tree made of light.** Thousands of shimmering particles form a three-dimensional Christmas tree, wrapped in a flowing spiral of light and crowned with a brilliant star.
- **A winter wonderland.** Moving auroras, distant snowy mountains, drifting snowflakes, an icy lake, and festive ornaments bring the scene to life.
- **An original Christmas soundtrack.** A 96-second instrumental piece accompanies the experience, with a seamless loop and adaptive audio format loading.
- **Festive greetings.** Christmas wishes accompany the scene, with layouts adapted for desktop and mobile screens.
- **Share the light.** Send the experience as a link, a festive QR code, or a specially designed greeting poster in desktop and mobile formats.

## Controls

| Control | What it does |
| --- | --- |
| Music | Play or pause the background soundtrack. |
| Replay | Watch the Christmas tree form again. |
| Fullscreen | Enter or leave the immersive fullscreen view, where supported. |
| Share | Copy the website link, preview the QR code or greeting posters, download an image, open its original file, or share an image using the device's native share options where available. |

On mobile, use the greeting arrows to browse Christmas wishes.

Music may require a tap or click before it can play, depending on browser autoplay policies. Native sharing and fullscreen availability depend on the browser, device, and security context.

## Built with

- HTML5, CSS3, and vanilla JavaScript
- Three.js, WebGL, and GLSL
- Vite
- Procedural visual effects, purpose-made artwork, and original music

## Run locally

To develop or explore the source code locally, use a compatible Node.js and npm installation.

From the project root, install the locked dependencies and start the development server:

```bash
npm ci
npm run dev
```

Open the local URL printed in your terminal.

To create and preview a production build:

```bash
npm run build
npm run preview
```

Production builds use an application-specific, fail-closed check with the locked Three.js 0.187.0, Vite 7.3.1 and Rollup 4.57.0 toolchain. The build excludes only the unused bundled `Triangle.closestPointToPoint` implementation, preserving the other bundled code. This is not a general-purpose Three.js distribution; that Triangle API is intentionally absent from production output. The installed dependency and its attribution remain unchanged. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the retained third-party notices.

The default relative base and the explicit root and GitHub Pages bases are qualified:

```bash
npm run build -- --base /
npm run build -- --base /christmas-symphony-of-light/
```

If the build protection rejects an input, do not bypass it or distribute the failed output. Changes to the locked inputs, build configuration or application bundle require renewed review and qualification.

The experience is designed for modern WebGL-capable browsers. Performance may vary according to the device, GPU, screen size, and network connection.

## License and asset rights

The project's own source code and associated documentation are licensed under the MIT License ([LICENSE](LICENSE)). Project-specific visual artwork, music, brand and sharing artwork are excluded from that software license and governed separately by [ASSET-RIGHTS.md](ASSET-RIGHTS.md).

Third-party libraries retain their respective licenses.

## Credits

Created by [CapricornFu](https://github.com/capricornfu).

Thank you for visiting, and Merry Christmas.

**Peace · Love · Joy**
