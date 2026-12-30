# Colliding Galaxies

Crash two galaxies into each other with 260,000 stars, right in your browser. Then run time backwards, or stand on a planet and watch the other galaxy rise.

**[Open in your browser](https://nguyenthienhieu71.github.io/colliding-galaxies/)** · English and Vietnamese

![Standing on a planet while the Andromeda galaxy rises over the horizon](docs/3.jpg)

## What is in it

- **Four encounters**: the Milky Way and Andromeda, the Antennae, the Whirlpool, the Cartwheel.
- **Build your own**: set mass, speed, tilt and direction of spin, then copy a link to send to friends.
- **Run it backwards**: the stars find their way back and the two galaxies heal.
- **Whose star is whose**: colour the two galaxies differently to see how they mix.

| The Whirlpool | The Cartwheel |
|---|---|
| ![](docs/1.jpg) | ![](docs/2.jpg) |

## How it is calculated

It follows the method Alar and Juri Toomre used in 1972: each galaxy is one heavy lump of dark matter, and the stars are so light that they are pulled but never pull back. That lets the graphics card move every star on its own, one million years per step. The calculation is reversible, so running backwards only means flipping the sign of time. On slower machines the page uses fewer stars.

| File | What it does |
|---|---|
| `src/physics.ts` | Forces, the paths of the two centres, how the stars are laid out at the start |
| `src/physics.test.ts` | Stars keep their orbits for 1.5 billion years, running backwards returns them to their places, and long tails grow only when the disc spins the same way as the encounter, just as the Toomres found |
| `src/shaders.ts`, `src/stage.ts` | The same calculation on the graphics card (transform feedback), and the drawing |

## What is not real

- The stars do not attract each other and there is no gas, so the bright patches of new stars are a guess based on tidal pull, not a gas simulation.
- The two centres slow down by Chandrasekhar's dynamical friction formula, with a strength I chose by eye. The dates are therefore only approximate.
- "Stars that hit each other ≈ 0" is not a result of the simulation. Real stars are so far apart that almost none ever collide.
- The meeting of the Milky Way and Andromeda is one scenario, not a forecast. See [Sawala et al., 2025](https://doi.org/10.1038/s41550-025-02563-1).

## Run it locally

```bash
npm install
npm run dev      # opens at http://localhost:5173
npm test
npm run build    # writes static files to dist
```

You need Node 22.18 or newer. Every push to `main` runs the tests on GitHub Actions, builds, and deploys to GitHub Pages.

Fonts: Anybody and Be Vietnam Pro, under the SIL Open Font License. Code: [MIT](LICENSE).
