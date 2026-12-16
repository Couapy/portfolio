# portfolio

This repository contains my portfolio.

## Installation

Before installing, [download and install Node.js](https://nodejs.org/en/download/) v24 or higher.

Installation could be done using [yarn](https://yarnpkg.com/):

```bash
yarn
```

Then start the development server with `yarn dev`, or build the site into `dist` with `yarn build`.

The build prints the CV to `dist/cv-mael-marchand.pdf` with Google Chrome, which must be installed.
The tests (`yarn test`) also need Chrome, plus `pdftotext` and `pdfinfo` from poppler.

## License

I chose the [MIT License](./LICENSE) as open-sourced license.
