# Contributing to Neuchâtel 3D

Thank you for wanting to help. This page says how a change gets from your computer into the city. [Adding to the city](docs/adding-to-the-city.md) says what you can add, which files to touch and what to measure.

## Report something

You do not need to write code to help. Open an [issue](https://github.com/jean-bovet/neuchatel-3d/issues/new/choose):

- **Defect** for something that looks wrong or does not work. Say where it is (a street name or the link of the view) and add a picture if you can.
- **Improvement** for something you would like to see added.

## Send a change

1. **Start with an issue.** Find the issue for your change or open one, and say that you are working on it. For anything large, wait for an answer before you start, so that your work is not lost.
2. **Fork the repository** on GitHub and make a branch from `main` in your copy. With write access, a branch in this repository works too. Nobody pushes to `main` directly.
3. **Make the change.** Keep it to one subject. [Adding to the city](docs/adding-to-the-city.md) has a section for each kind of change, with the files to touch and the traps.
4. **Check it.** Run `npm run check`, and `npm test` if your computer has a graphics chip. Look at the result on desktop and as a phone, in light and dark, and apply the row for your change in [checks by change](docs/adding-to-the-city.md#checks-by-change). [Development notes](docs/development.md) explain how to run, build and test.
5. **Open a pull request** against `main`. Pushing your branch and opening the pull request need nobody's permission. The form asks what changed, how you checked it, and for before and after pictures. Say what you could not check.
6. **Review.** The automatic checks run on your pull request. The maintainer reads it, may ask for changes, runs the full verification and merges it when it is ready.

You need Node.js 22.12 or later and a browser with WebGL 2. The city data is included.

If you work with an AI agent, it reads [AGENTS.md](AGENTS.md), which holds these rules in the form agents need.

## Rules that matter here

- **Everything you send is public.** Leave out personal photos, email addresses, passwords and folder paths from your computer.
- **Measured positions stay measured.** Buildings and terrain come from the Swiss survey, and road centrelines from OpenStreetMap. Add detail on them; do not move them to look better.
- **Name your sources.** For new data or images, say where they come from and under which licence. Only material whose terms allow it can be included. See [LICENSES.md](LICENSES.md).
- **Write your own rendering code.** Do not copy geometry, shaders or assets from other projects.
- **The city must stay fast.** Measure before and after, as the guide describes, and put the figures in the pull request.

## Licence of your contribution

The original software and documentation are under the [MIT licence](LICENSE). By sending a change you agree that your code and text are published under the same licence. Map data that you add keeps the terms of its source.

## The street review

The streets are being reviewed one by one in [issue #70](https://github.com/jean-bovet/neuchatel-3d/issues/70), and the centre in [issue #71](https://github.com/jean-bovet/neuchatel-3d/issues/71). If your change touches a street, read [the handoff guide](docs/street-review.md) first and say so in the issue, so that two people do not work on the same street.
